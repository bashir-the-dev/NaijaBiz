import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  MessageSquarePlus,
  Mic,
  MicOff,
  Paperclip,
  ReceiptText,
  RotateCcw,
  Send,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { COMPACT_INPUT_CLASS, StatusLabel } from '../components/ui';
import { useStore } from '../context/StoreContext';
import type { AiDraft, ExpenseCategory, LanguageMode, PaymentMethod } from '../types';
import { blobToTransmittableAudio } from '../utils/audio';
import { formatNaira, formatTimeNow } from '../utils/format';

const SUGGESTED_PROMPTS = [
  'How much did I sell today?',
  'Add 20 cartons of Indomie to my inventory.',
  "Record today's transportation expenses of ₦8,500.",
  'Show me my best-selling products.',
  'Which products are running low?',
];

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Transportation',
  'Electricity',
  'Rent',
  'Staff salaries',
  'Restocking',
  'Maintenance',
  'Other',
];

const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'Bank Transfer', 'POS Card'];

interface DraftCardProps {
  conversationId: string;
  messageId: string;
  draft: AiDraft;
}

function DraftCard({ conversationId, messageId, draft }: DraftCardProps) {
  const { data, updateDraftInMessage, confirmDraft, cancelDraft, navigate, showToast } = useStore();
  const [editing, setEditing] = useState(false);
  const datalistId = useId();

  const isConfirmed = draft.status === 'confirmed';
  const isCancelled = draft.status === 'cancelled';

  const cardLabel =
    draft.title ||
    (draft.type === 'expense'
      ? 'Prepared Expense Record'
      : draft.type === 'restock'
        ? 'Prepared Restock Entry'
        : draft.type === 'invoice'
          ? 'Prepared Invoice Draft'
          : 'Prepared Sales Record');

  const computedTotal =
    draft.type === 'expense'
      ? Number(draft.total) || 0
      : Number(draft.total) || (Number(draft.quantity) || 1) * (Number(draft.unitPrice) || 0);

  const matchedProduct = useMemo(() => {
    const needle = (draft.productName || '').trim().toLowerCase();
    if (!needle) return undefined;
    return data.products.find((p) => {
      const pn = p.name.toLowerCase();
      return pn === needle || pn.includes(needle) || needle.includes(pn.split('(')[0].trim());
    });
  }, [data.products, draft.productName]);

  const draftQty = Number(draft.quantity) || 1;
  const hasLowStockConflict =
    draft.type === 'sale' &&
    draft.status === 'draft' &&
    matchedProduct !== undefined &&
    matchedProduct.quantity < draftQty;

  const handleConfirm = () => {
    if (computedTotal <= 0 && draft.type !== 'restock') {
      showToast('Enter a valid amount greater than ₦0 before confirming.', 'warning');
      setEditing(true);
      return;
    }
    setEditing(false);
    confirmDraft(conversationId, messageId);
  };

  return (
    <article
      className={`rounded-xl p-4 flex flex-col gap-3.5 transition-all duration-150 ${
        isConfirmed
          ? 'bg-surface border border-primary shadow-[0_2px_10px_rgba(8,116,67,0.08)]'
          : isCancelled
            ? 'bg-surface-container-low border border-outline-variant opacity-80'
            : 'bg-primary-container/85 border border-dashed border-primary shadow-[0_2px_10px_rgba(8,116,67,0.08)]'
      }`}
    >
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <ReceiptText className="w-4 h-4 text-primary shrink-0" />
          <h3 className="text-sm font-semibold text-on-primary-container truncate">{cardLabel}</h3>
        </div>
        {isConfirmed ? (
          <StatusLabel tone="success" label="Confirmed" />
        ) : isCancelled ? (
          <StatusLabel tone="muted" label="Discarded" />
        ) : (
          <StatusLabel tone="warning" label="Needs Confirmation" />
        )}
      </header>

      {/* Read vs Inline Edit Mode */}
      {!editing ? (
        <div className="bg-surface border border-outline-variant rounded-lg p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {draft.type === 'expense' ? (
            <>
              <div className="col-span-2">
                <span className="text-xs text-on-surface-variant block">Description</span>
                <span className="text-sm font-medium text-on-surface">
                  {draft.description || draft.productName || 'Shop Expense'}
                </span>
              </div>
              <div>
                <span className="text-xs text-on-surface-variant block">Category</span>
                <span className="text-sm font-medium text-on-surface">
                  {draft.category || 'Other'}
                </span>
              </div>
              <div>
                <span className="text-xs text-on-surface-variant block">Amount</span>
                <span className="text-sm font-bold text-primary tabular-nums">
                  {formatNaira(computedTotal)}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="col-span-2 sm:col-span-1">
                <span className="text-xs text-on-surface-variant block">Product</span>
                <span className="text-sm font-medium text-on-surface">
                  {draft.productName || 'Item'}
                </span>
              </div>
              <div>
                <span className="text-xs text-on-surface-variant block">Quantity</span>
                <span className="text-sm font-medium text-on-surface tabular-nums">
                  {draftQty} {draft.unit || matchedProduct?.unit || 'units'}
                </span>
              </div>
              <div>
                <span className="text-xs text-on-surface-variant block">
                  {draft.type === 'invoice' ? 'Customer' : 'Unit Price'}
                </span>
                <span className="text-sm font-medium text-on-surface tabular-nums">
                  {draft.type === 'invoice'
                    ? draft.customerName || 'Walk-in'
                    : formatNaira(draft.unitPrice ?? 0)}
                </span>
              </div>
              <div>
                <span className="text-xs text-on-surface-variant block">Total</span>
                <span className="text-sm font-bold text-primary tabular-nums">
                  {formatNaira(computedTotal)}
                </span>
              </div>
              {(draft.type === 'sale' || draft.customerName) && (
                <div className="col-span-2 sm:col-span-4 pt-2 border-t border-outline-variant flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-on-surface-variant">
                  {draft.type === 'sale' && (
                    <span>
                      Payment:{' '}
                      <strong className="font-semibold text-on-surface">
                        {draft.paymentMethod || 'Cash'}
                      </strong>
                    </span>
                  )}
                  {draft.customerName && (
                    <span>
                      Customer:{' '}
                      <strong className="font-semibold text-on-surface">{draft.customerName}</strong>
                    </span>
                  )}
                  {matchedProduct && draft.type === 'sale' && (
                    <span className="tabular-nums">
                      Current stock:{' '}
                      <strong className="font-semibold text-on-surface">
                        {matchedProduct.quantity} {matchedProduct.unit}
                      </strong>
                    </span>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="bg-surface border border-outline-variant rounded-lg p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {draft.type === 'expense' ? (
            <>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs font-medium text-on-surface-variant">Description</span>
                <input
                  type="text"
                  value={draft.description ?? ''}
                  onChange={(e) =>
                    updateDraftInMessage(conversationId, messageId, {
                      description: e.target.value,
                    })
                  }
                  className={COMPACT_INPUT_CLASS}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">Category</span>
                <select
                  value={draft.category || 'Other'}
                  onChange={(e) =>
                    updateDraftInMessage(conversationId, messageId, { category: e.target.value })
                  }
                  className={COMPACT_INPUT_CLASS}
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">Amount (₦)</span>
                <input
                  type="number"
                  min={0}
                  value={draft.total ?? 0}
                  onChange={(e) =>
                    updateDraftInMessage(conversationId, messageId, {
                      total: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${COMPACT_INPUT_CLASS} tabular-nums`}
                />
              </label>
            </>
          ) : (
            <>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs font-medium text-on-surface-variant">Product</span>
                <input
                  type="text"
                  list={datalistId}
                  value={draft.productName ?? ''}
                  onChange={(e) =>
                    updateDraftInMessage(conversationId, messageId, {
                      productName: e.target.value,
                    })
                  }
                  className={COMPACT_INPUT_CLASS}
                />
                <datalist id={datalistId}>
                  {data.products.map((p) => (
                    <option key={p.id} value={p.name} />
                  ))}
                </datalist>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">Quantity</span>
                <input
                  type="number"
                  min={1}
                  value={draft.quantity ?? 1}
                  onChange={(e) =>
                    updateDraftInMessage(conversationId, messageId, {
                      quantity: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={`${COMPACT_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">Unit</span>
                <input
                  type="text"
                  value={draft.unit ?? 'units'}
                  onChange={(e) =>
                    updateDraftInMessage(conversationId, messageId, {
                      unit: e.target.value,
                    })
                  }
                  className={COMPACT_INPUT_CLASS}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">Unit Price (₦)</span>
                <input
                  type="number"
                  min={0}
                  value={draft.unitPrice ?? 0}
                  onChange={(e) =>
                    updateDraftInMessage(conversationId, messageId, {
                      unitPrice: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${COMPACT_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">
                  Customer (optional)
                </span>
                <input
                  type="text"
                  value={draft.customerName ?? ''}
                  placeholder="Walk-in Customer"
                  onChange={(e) =>
                    updateDraftInMessage(conversationId, messageId, {
                      customerName: e.target.value,
                    })
                  }
                  className={COMPACT_INPUT_CLASS}
                />
              </label>
              {draft.type === 'sale' && (
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="text-xs font-medium text-on-surface-variant">
                    Payment Method
                  </span>
                  <select
                    value={draft.paymentMethod || 'Cash'}
                    onChange={(e) =>
                      updateDraftInMessage(conversationId, messageId, {
                        paymentMethod: e.target.value as PaymentMethod,
                      })
                    }
                    className={COMPACT_INPUT_CLASS}
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </>
          )}
        </div>
      )}

      {/* Stock warning when draft quantity exceeds tracked stock */}
      {hasLowStockConflict && matchedProduct && (
        <div className="rounded-lg bg-warning-container border border-warning/30 px-3 py-2 flex items-start gap-2 text-xs text-on-warning-container">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Stock check: Only <strong>{matchedProduct.quantity} {matchedProduct.unit}</strong> of{' '}
            {matchedProduct.name} currently in inventory. Confirming will record the sale and set
            remaining stock to 0.
          </span>
        </div>
      )}

      {/* Actions or Confirmed Banner */}
      {isConfirmed ? (
        <div className="bg-success-container text-on-success-container rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {draft.confirmedNote || `Confirmed & saved (#${draft.confirmedRef || 'OK'})`}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {(draft.type === 'sale' || draft.type === 'invoice') && (
              <button
                type="button"
                onClick={() =>
                  navigate('invoices', {
                    invoiceId: draft.confirmedInvoiceId,
                  })
                }
                className="text-xs font-semibold underline whitespace-nowrap"
              >
                Print Receipt
              </button>
            )}
            {draft.type === 'restock' && (
              <button
                type="button"
                onClick={() =>
                  navigate('inventory', {
                    inventoryFilter: 'All',
                    inventoryQuery: draft.productName || '',
                  })
                }
                className="text-xs font-semibold underline whitespace-nowrap"
              >
                View Stock
              </button>
            )}
            {draft.type === 'expense' && (
              <button
                type="button"
                onClick={() => navigate('expenses')}
                className="text-xs font-semibold underline whitespace-nowrap"
              >
                View Expenses
              </button>
            )}
          </div>
        </div>
      ) : isCancelled ? (
        <p className="text-xs text-on-surface-variant">
          This draft was discarded. No changes were written to your ledger.
        </p>
      ) : (
        <footer className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 bg-primary text-on-primary hover:bg-secondary px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Confirm Transaction</span>
          </button>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1.5 bg-surface text-on-surface border border-outline-variant hover:bg-surface-container px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{editing ? 'Done Editing' : 'Edit Details'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              cancelDraft(conversationId, messageId);
            }}
            className="text-xs font-medium text-on-surface-variant hover:text-on-error-container px-2.5 py-2 transition-colors whitespace-nowrap"
          >
            Discard
          </button>
        </footer>
      )}
    </article>
  );
}

export function AiAssistantPage() {
  const {
    data,
    updateProfile,
    createConversation,
    selectConversation,
    deleteConversation,
    appendMessage,
    buildAiContext,
    pendingAiPrompt,
    clearPendingAiPrompt,
    showToast,
  } = useStore();

  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [attachedImage, setAttachedImage] = useState<{
    name: string;
    mimeType: string;
    dataUrl: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const composerInputRef = useRef<HTMLInputElement>(null);
  const threadEndRef = useRef<HTMLDivElement>(null);
  const sentPendingRef = useRef<string>('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const speechRecRef = useRef<{ stop?: () => void } | null>(null);
  const pendingVoiceActionRef = useRef<'cancel' | 'transcribe' | 'send'>('transcribe');

  const activeConv =
    data.conversations.find((c) => c.id === data.activeConversationId) ?? data.conversations[0];

  const todayConvs = data.conversations.filter((c) => c.group === 'TODAY');
  const yesterdayConvs = data.conversations.filter((c) => c.group === 'YESTERDAY');

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length, sending]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? inputText).trim();
    if ((!text && !attachedImage) || sending || !activeConv) return;

    const currentImage = attachedImage;
    setInputText('');
    setAttachedImage(null);
    setSending(true);

    const userMsg = {
      id: `msg-${Date.now()}-u`,
      role: 'user' as const,
      text: text || 'Please read this receipt and prepare a draft record.',
      timestamp: formatTimeNow(),
      imagePreview: currentImage?.dataUrl,
    };

    const historySnapshot = activeConv.messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    appendMessage(activeConv.id, userMsg);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          language: data.profile.language,
          storeContext: buildAiContext(),
          history: historySnapshot,
          image: currentImage
            ? { mimeType: currentImage.mimeType, data: currentImage.dataUrl }
            : undefined,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        appendMessage(activeConv.id, {
          id: `msg-${Date.now()}-err`,
          role: 'assistant',
          text: payload?.error || 'Could not reach the AI assistant right now.',
          timestamp: formatTimeNow(),
          isError: true,
        });
      } else {
        appendMessage(activeConv.id, {
          id: `msg-${Date.now()}-a`,
          role: 'assistant',
          text: payload.reply,
          timestamp: formatTimeNow(),
          toolSummary: payload.toolSummary,
          draft: payload.draft ? { ...payload.draft, status: 'draft' } : null,
        });
      }
    } catch {
      appendMessage(activeConv.id, {
        id: `msg-${Date.now()}-net`,
        role: 'assistant',
        text: 'Network error while contacting the AI assistant. Please check your connection and try again.',
        timestamp: formatTimeNow(),
        isError: true,
      });
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (pendingAiPrompt && sentPendingRef.current !== pendingAiPrompt) {
      sentPendingRef.current = pendingAiPrompt;
      const p = pendingAiPrompt;
      clearPendingAiPrompt();
      void sendMessage(p);
    }
  }, [pendingAiPrompt]);

  const handleRetryLast = () => {
    if (!activeConv || sending) return;
    const lastUserMsg = [...activeConv.messages].reverse().find((m) => m.role === 'user');
    if (lastUserMsg) {
      void sendMessage(lastUserMsg.text);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please attach an image file (JPG, PNG, or WebP).', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachedImage({
          name: file.name,
          mimeType: file.type,
          dataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const cleanupRecordingHardware = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setListening(false);
    setRecordingSeconds(0);
  };

  useEffect(() => {
    return () => {
      if (recordTimerRef.current !== null) {
        window.clearInterval(recordTimerRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        pendingVoiceActionRef.current = 'cancel';
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore teardown error.
        }
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      speechRecRef.current?.stop?.();
    };
  }, []);

  const stopRecordingWithAction = (action: 'cancel' | 'transcribe' | 'send') => {
    pendingVoiceActionRef.current = action;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      return;
    }
    speechRecRef.current?.stop?.();
    cleanupRecordingHardware();
  };

  const transcribeRecordedBlob = async (blob: Blob, autoSend: boolean) => {
    if (blob.size < 256) {
      showToast('Recording was too short. Hold the mic a moment while speaking.', 'warning');
      return;
    }
    setTranscribing(true);
    try {
      const { base64, mimeType } = await blobToTransmittableAudio(blob);
      const res = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audio: { data: base64, mimeType },
          language: data.profile.language,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json?.error || 'Could not transcribe voice recording.', 'error');
        return;
      }
      const spokenText = typeof json?.text === 'string' ? json.text.trim() : '';
      if (!spokenText) {
        showToast('No speech detected. Please try again.', 'warning');
        return;
      }
      if (autoSend) {
        await sendMessage(spokenText);
      } else {
        setInputText((prev) => (prev ? `${prev} ${spokenText}` : spokenText));
        composerInputRef.current?.focus();
      }
    } catch {
      showToast('Network error while transcribing voice audio.', 'error');
    } finally {
      setTranscribing(false);
    }
  };

  const startSpeechFallback = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('Microphone recording is not supported in this browser.', 'warning');
      return;
    }
    try {
      const recognition = new SpeechRec() as {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      speechRecRef.current = recognition;
      recognition.lang = 'en-NG';
      recognition.interimResults = false;
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
          composerInputRef.current?.focus();
        }
      };
      recognition.onerror = () => {
        setListening(false);
        showToast('Could not capture audio. Please type instead.', 'warning');
      };
      recognition.onend = () => setListening(false);
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      showToast('Voice input could not start.', 'warning');
    }
  };

  const handleVoiceToggle = async () => {
    if (transcribing || sending) return;

    if (listening) {
      stopRecordingWithAction('transcribe');
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      startSpeechFallback();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const chosenType = preferredTypes.find((t) => MediaRecorder.isTypeSupported?.(t));
      const recorder = chosenType
        ? new MediaRecorder(stream, { mimeType: chosenType })
        : new MediaRecorder(stream);

      mediaStreamRef.current = stream;
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      pendingVoiceActionRef.current = 'transcribe';

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onerror = () => {
        cleanupRecordingHardware();
        showToast('Audio recording stopped unexpectedly. Please try again.', 'warning');
      };

      recorder.onstop = () => {
        const action = pendingVoiceActionRef.current;
        const blobType = recorder.mimeType || chosenType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: blobType });
        audioChunksRef.current = [];
        cleanupRecordingHardware();
        if (action !== 'cancel') {
          void transcribeRecordedBlob(blob, action === 'send');
        }
      };

      setRecordingSeconds(0);
      setListening(true);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 59) {
            stopRecordingWithAction('transcribe');
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
      recorder.start(250);
    } catch (err) {
      cleanupRecordingHardware();
      const errName = err instanceof DOMException ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        showToast(
          'Microphone permission was denied. Allow microphone access in your browser site settings.',
          'warning'
        );
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        showToast('No microphone device found on this device.', 'warning');
      } else {
        showToast('Could not access microphone. Please check permissions or type instead.', 'warning');
      }
    }
  };

  const renderConversationRow = (conv: typeof data.conversations[number]) => {
    const active = conv.id === activeConv?.id;
    const hasPendingDraft = conv.messages.some((m) => m.draft?.status === 'draft');
    return (
      <div key={conv.id} className="group flex items-center gap-1">
        <button
          type="button"
          onClick={() => selectConversation(conv.id)}
          className={`flex-1 min-w-0 text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
            active
              ? 'bg-primary-container text-on-primary-container font-semibold'
              : 'text-on-surface hover:bg-surface-container'
          }`}
        >
          <span className="truncate">{conv.title}</span>
          {hasPendingDraft && (
            <span className="text-[11px] font-semibold text-on-warning-container shrink-0">
              Draft
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => deleteConversation(conv.id)}
          aria-label={`Delete ${conv.title}`}
          className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 p-1.5 text-on-surface-variant hover:text-on-error-container transition-opacity"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  return (
    <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 min-h-[calc(100vh-4rem)]">
      {/* Conversation History Sidebar */}
      <aside className="hidden xl:flex xl:col-span-3 bg-surface border-r border-outline-variant p-4 flex-col gap-5 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
        <button
          type="button"
          onClick={() => {
            createConversation();
            composerInputRef.current?.focus();
          }}
          className="w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary hover:bg-secondary px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>New Conversation</span>
        </button>

        {todayConvs.length > 0 && (
          <div className="flex flex-col gap-1">
            <p className="text-[11px] font-semibold text-on-surface-variant px-2 mb-1">Today</p>
            {todayConvs.map(renderConversationRow)}
          </div>
        )}

        {yesterdayConvs.length > 0 && (
          <div className="flex flex-col gap-1">
            <p className="text-[11px] font-semibold text-on-surface-variant px-2 mb-1">
              Yesterday
            </p>
            {yesterdayConvs.map(renderConversationRow)}
          </div>
        )}
      </aside>

      {/* Main Conversation Panel */}
      <main className="xl:col-span-9 flex flex-col justify-between p-4 lg:p-6 gap-4 max-w-4xl w-full mx-auto">
        {/* Suggested Prompts Bar */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 xl:hidden">
            <select
              aria-label="Select conversation"
              value={activeConv?.id}
              onChange={(e) => selectConversation(e.target.value)}
              className="flex-1 min-w-0 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs font-medium focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {data.conversations.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            {activeConv && (
              <button
                type="button"
                onClick={() => deleteConversation(activeConv.id)}
                aria-label="Delete current conversation"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-outline-variant bg-surface text-on-surface-variant hover:text-on-error-container shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                createConversation();
                composerInputRef.current?.focus();
              }}
              className="px-3 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold whitespace-nowrap shrink-0"
            >
              New Chat
            </button>
          </div>

          <div className="bg-surface border border-outline-variant rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-on-surface">
              NaijaBiz Agent · English &amp; Nigerian Pidgin
            </span>
            <span className="text-on-surface-variant">
              Drafts await your confirmation before saving
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-on-surface-variant mr-1">Try asking:</span>
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setInputText(prompt);
                  composerInputRef.current?.focus();
                }}
                className="px-3 py-1.5 rounded-lg bg-surface border border-outline-variant hover:border-primary hover:bg-primary-container/50 text-xs font-medium text-on-surface transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation Thread */}
        <div className="flex-1 flex flex-col gap-5 py-2 overflow-y-auto" aria-live="polite">
          {activeConv && activeConv.messages.length === 0 && (
            <div className="my-auto py-10 text-center flex flex-col items-center gap-3">
              <h2 className="text-lg font-bold text-on-surface">
                Start a conversation in English or Pidgin
              </h2>
              <p className="text-sm text-on-surface-variant max-w-md">
                Ask about today&rsquo;s Naira sales, low-stock items, or tell me to record a sale,
                expense, restock, or customer invoice. Nothing saves until you confirm.
              </p>
              <div className="flex flex-wrap justify-center gap-2 mt-2">
                {[
                  'Abeg, I sell 3 cartons of Indomie at ₦12,000',
                  'Which products are running low?',
                ].map((quick) => (
                  <button
                    key={quick}
                    type="button"
                    onClick={() => void sendMessage(quick)}
                    className="px-3.5 py-2 rounded-lg bg-primary-container border border-primary/30 text-xs font-semibold text-on-primary-container hover:bg-secondary-container transition-colors"
                  >
                    {quick}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeConv?.messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="self-end flex flex-col items-end gap-1 max-w-md">
                  <div className="bg-secondary text-on-secondary rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm flex flex-col gap-2">
                    {msg.imagePreview && (
                      <img
                        src={msg.imagePreview}
                        alt="Attached receipt"
                        className="rounded-lg max-h-48 w-auto object-cover border border-white/20"
                      />
                    )}
                    <p className="text-sm leading-relaxed">{msg.text}</p>
                  </div>
                  <span className="text-[11px] text-on-surface-variant px-1 tabular-nums">
                    {msg.timestamp}
                  </span>
                </div>
              );
            }

            if (msg.isError) {
              return (
                <div
                  key={msg.id}
                  className="self-start max-w-xl bg-error-container border border-error/30 text-on-error-container rounded-xl px-4 py-3 flex flex-col gap-2 text-sm"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{msg.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRetryLast}
                    className="self-start inline-flex items-center gap-1.5 text-xs font-semibold underline"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retry last message
                  </button>
                </div>
              );
            }

            const isPendingDraft = msg.draft && msg.draft.status === 'draft';

            return (
              <div key={msg.id} className="self-start flex flex-col gap-1.5 max-w-2xl w-full">
                {msg.toolSummary && (
                  <div
                    className={`inline-flex items-center gap-1.5 self-start text-xs font-medium ${
                      isPendingDraft
                        ? 'text-on-warning-container'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {isPendingDraft ? (
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                    )}
                    <span>{msg.toolSummary}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{msg.timestamp}</span>
                  </div>
                )}

                <div className="bg-surface border border-outline-variant rounded-2xl rounded-tl-sm p-4 shadow-sm flex flex-col gap-3.5">
                  <p className="text-sm leading-relaxed text-on-surface">{msg.text}</p>
                  {msg.draft && (
                    <DraftCard
                      conversationId={activeConv.id}
                      messageId={msg.id}
                      draft={msg.draft}
                    />
                  )}
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="self-start flex items-center gap-2 text-xs text-on-surface-variant bg-surface border border-outline-variant rounded-xl px-4 py-3">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>Checking your store records and preparing a response...</span>
            </div>
          )}

          <div ref={threadEndRef} />
        </div>

        {/* Bottom Message Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="bg-surface border border-outline-variant rounded-xl p-2 shadow-sm flex flex-col gap-2 sticky bottom-16 lg:bottom-4"
        >
          {attachedImage && (
            <div className="flex items-center justify-between gap-2 bg-surface-container-low rounded-lg px-3 py-1.5 text-xs">
              <span className="truncate text-on-surface font-medium">
                Attached: {attachedImage.name}
              </span>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                aria-label="Remove attachment"
                className="text-on-surface-variant hover:text-on-surface p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {listening && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-primary-container/90 border border-primary/30 rounded-lg px-3 py-2 text-xs">
              <div className="flex items-center gap-2 text-on-primary-container font-semibold">
                <Mic className="w-4 h-4 text-primary shrink-0" />
                <span>Recording audio</span>
                <span className="font-mono tabular-nums text-primary">
                  {Math.floor(recordingSeconds / 60)}:{String(recordingSeconds % 60).padStart(2, '0')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => stopRecordingWithAction('cancel')}
                  className="px-2.5 py-1 rounded-md bg-surface border border-outline-variant text-on-surface-variant hover:text-on-surface font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => stopRecordingWithAction('transcribe')}
                  className="px-2.5 py-1 rounded-md bg-surface border border-primary/40 text-on-primary-container hover:bg-surface-container font-semibold transition-colors"
                >
                  To Text
                </button>
                <button
                  type="button"
                  onClick={() => stopRecordingWithAction('send')}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-primary text-on-primary hover:bg-secondary font-semibold transition-colors"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop &amp; Send</span>
                </button>
              </div>
            </div>
          )}

          {transcribing && (
            <div className="flex items-center gap-2 bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-xs text-on-surface-variant">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
              <span>Transcribing your voice recording...</span>
            </div>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach receipt or photo"
              title="Attach receipt image"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface shrink-0 transition-colors"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <input
              ref={composerInputRef}
              type="text"
              aria-label="Message to NaijaBiz AI"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                data.profile.language === 'Pidgin'
                  ? 'Talk to NaijaBiz for Pidgin (e.g. "I sell 5 cartons Indomie...")'
                  : 'Type or tap mic in English or Pidgin...'
              }
              className="flex-1 min-w-0 border-0 bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none px-1"
            />
            <button
              type="button"
              disabled={transcribing || sending}
              onClick={() => void handleVoiceToggle()}
              aria-label={listening ? 'Stop voice recording' : 'Record voice message'}
              title={listening ? 'Stop recording' : 'Record voice note'}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-lg shrink-0 transition-colors disabled:opacity-50 ${
                listening
                  ? 'bg-error-container text-on-error-container'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <select
              aria-label="AI Language"
              value={data.profile.language}
              onChange={(e) => updateProfile({ language: e.target.value as LanguageMode })}
              className="hidden sm:block rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1.5 text-xs font-medium text-on-surface shrink-0 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="EN + Pidgin">EN + Pidgin</option>
              <option value="English">English</option>
              <option value="Pidgin">Pidgin</option>
            </select>
            <button
              type="submit"
              disabled={sending || transcribing || (!inputText.trim() && !attachedImage)}
              aria-label="Send message"
              className="inline-flex items-center gap-1.5 bg-primary text-on-primary hover:bg-secondary disabled:opacity-50 px-4 py-2 rounded-lg text-sm font-semibold shrink-0 transition-colors whitespace-nowrap"
            >
              <span>Send</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

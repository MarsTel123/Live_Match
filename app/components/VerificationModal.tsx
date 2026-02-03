'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Phone, ArrowRight, CheckCircle, RefreshCw, ShieldCheck } from 'lucide-react';

interface VerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerified: (type: 'email' | 'phone') => void;
  email?: string;
  phone?: string;
  defaultType?: 'email' | 'phone';
  required?: boolean; // If true, user cannot skip
}

type Step = 'choose' | 'enter-code';

export default function VerificationModal({
  isOpen,
  onClose,
  onVerified,
  email,
  phone,
  defaultType,
  required = false,
}: VerificationModalProps) {
  const [step, setStep] = useState<Step>('choose');
  const [verificationType, setVerificationType] = useState<'email' | 'phone'>(defaultType || 'email');
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      // If only one option available, skip to code entry
      if ((email && !phone) || (!email && phone)) {
        setVerificationType(email ? 'email' : 'phone');
        if (defaultType) {
          handleSendCode(email ? 'email' : 'phone');
        }
      } else if (defaultType) {
        setVerificationType(defaultType);
      }
    } else {
      // Reset state when closing
      setStep('choose');
      setCode(['', '', '', '', '', '']);
      setError('');
      setSuccess(false);
    }
  }, [isOpen, email, phone, defaultType]);

  // Countdown timer for resend
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleSendCode = async (type: 'email' | 'phone') => {
    const contact = type === 'email' ? email : phone;
    if (!contact) {
      setError(`No ${type} address provided`);
      return;
    }

    setSending(true);
    setError('');

    try {
      const response = await fetch('/api/verification/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, contact }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to send code');
        setSending(false);
        return;
      }

      setVerificationType(type);
      setStep('enter-code');
      setCountdown(60); // 60 second cooldown for resend
      setSending(false);

      // Focus first input
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    } catch (err) {
      setError('Failed to send verification code');
      setSending(false);
    }
  };

  const handleCodeChange = (index: number, value: string) => {
    // Only allow digits
    const digit = value.replace(/\D/g, '').slice(-1);
    
    const newCode = [...code];
    newCode[index] = digit;
    setCode(newCode);
    setError('');

    // Move to next input
    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all digits entered
    if (digit && index === 5) {
      const fullCode = [...newCode.slice(0, 5), digit].join('');
      if (fullCode.length === 6) {
        handleVerifyCode(fullCode);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    
    if (pastedData.length === 6) {
      const newCode = pastedData.split('');
      setCode(newCode);
      inputRefs.current[5]?.focus();
      handleVerifyCode(pastedData);
    }
  };

  const handleVerifyCode = async (codeString?: string) => {
    const verifyCode = codeString || code.join('');
    const contact = verificationType === 'email' ? email : phone;

    if (!contact || verifyCode.length !== 6) {
      setError('Please enter the complete 6-digit code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/verification/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: verificationType,
          contact,
          code: verifyCode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Invalid verification code');
        setLoading(false);
        // Clear code on error
        setCode(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
        return;
      }

      setSuccess(true);
      setLoading(false);

      // Notify parent and close after a moment
      setTimeout(() => {
        onVerified(verificationType);
        onClose();
      }, 1500);
    } catch (err) {
      setError('Failed to verify code');
      setLoading(false);
    }
  };

  const handleResend = () => {
    if (countdown > 0) return;
    setCode(['', '', '', '', '', '']);
    handleSendCode(verificationType);
  };

  const maskedContact = verificationType === 'email'
    ? email?.replace(/(.{2})(.*)(@.*)/, '$1***$3')
    : phone?.replace(/(\d{3})\d{4}(\d{3})/, '($1) ***-$2');

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-dark-950/80 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={!required ? onClose : undefined}
          />

          {/* Modal Content */}
          <motion.div
            className="relative card card-elevated p-6 max-w-md w-full overflow-hidden"
            initial={{ scale: 0.9, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 30 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          >
            {/* Close Button */}
            {!required && (
              <button
                onClick={onClose}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-dark-700 hover:bg-dark-600 flex items-center justify-center transition-colors z-10"
              >
                <X size={18} className="text-slate-400" />
              </button>
            )}

            <AnimatePresence mode="wait">
              {/* Step 1: Choose verification method */}
              {step === 'choose' && !success && (
                <motion.div
                  key="choose"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  {/* Header */}
                  <div className="text-center mb-6">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-purple-500/20 to-purple-700/20 border border-purple-500/30 flex items-center justify-center">
                      <ShieldCheck size={32} className="text-purple-400" />
                    </div>
                    <h2
                      className="text-xl font-bold text-slate-100 mb-2"
                      style={{ fontFamily: 'var(--font-bricolage)' }}
                    >
                      Verify Your Account
                    </h2>
                    <p className="text-slate-400 text-sm">
                      Choose how you'd like to receive your verification code
                    </p>
                  </div>

                  {/* Options */}
                  <div className="space-y-3 mb-6">
                    {email && (
                      <button
                        onClick={() => handleSendCode('email')}
                        disabled={sending}
                        className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${
                          sending && verificationType === 'email'
                            ? 'border-purple-500 bg-purple-600/10'
                            : 'border-dark-600 bg-dark-800/50 hover:border-purple-500/50'
                        } disabled:opacity-70`}
                      >
                        <div className="w-12 h-12 rounded-xl bg-dark-700 flex items-center justify-center">
                          <Mail className="text-purple-400" size={24} />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-slate-100">Email</p>
                          <p className="text-sm text-slate-400">{email}</p>
                        </div>
                        {sending && verificationType === 'email' ? (
                          <motion.div
                            className="w-5 h-5 border-2 border-purple-500/30 border-t-purple-500 rounded-full"
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                          />
                        ) : (
                          <ArrowRight className="text-slate-500" size={20} />
                        )}
                      </button>
                    )}

                    {phone && (
                      <button
                        onClick={() => handleSendCode('phone')}
                        disabled={sending}
                        className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${
                          sending && verificationType === 'phone'
                            ? 'border-purple-500 bg-purple-600/10'
                            : 'border-dark-600 bg-dark-800/50 hover:border-purple-500/50'
                        } disabled:opacity-70`}
                      >
                        <div className="w-12 h-12 rounded-xl bg-dark-700 flex items-center justify-center">
                          <Phone className="text-purple-400" size={24} />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-slate-100">Phone (SMS)</p>
                          <p className="text-sm text-slate-400">{phone}</p>
                        </div>
                        {sending && verificationType === 'phone' ? (
                          <motion.div
                            className="w-5 h-5 border-2 border-purple-500/30 border-t-purple-500 rounded-full"
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                          />
                        ) : (
                          <ArrowRight className="text-slate-500" size={20} />
                        )}
                      </button>
                    )}
                  </div>

                  {error && (
                    <p className="text-rose text-sm text-center mb-4">{error}</p>
                  )}

                  {!required && (
                    <button
                      onClick={onClose}
                      className="w-full text-center text-slate-500 text-sm hover:text-slate-300 transition-colors"
                    >
                      Skip for now
                    </button>
                  )}
                </motion.div>
              )}

              {/* Step 2: Enter verification code */}
              {step === 'enter-code' && !success && (
                <motion.div
                  key="enter-code"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                >
                  {/* Back button */}
                  {email && phone && (
                    <button
                      onClick={() => setStep('choose')}
                      className="text-slate-400 text-sm hover:text-slate-200 mb-4 flex items-center gap-1"
                    >
                      ← Change method
                    </button>
                  )}

                  {/* Header */}
                  <div className="text-center mb-6">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-purple-500/20 to-purple-700/20 border border-purple-500/30 flex items-center justify-center">
                      {verificationType === 'email' ? (
                        <Mail size={32} className="text-purple-400" />
                      ) : (
                        <Phone size={32} className="text-purple-400" />
                      )}
                    </div>
                    <h2
                      className="text-xl font-bold text-slate-100 mb-2"
                      style={{ fontFamily: 'var(--font-bricolage)' }}
                    >
                      Enter Verification Code
                    </h2>
                    <p className="text-slate-400 text-sm">
                      We sent a 6-digit code to{' '}
                      <span className="text-slate-200 font-medium">{maskedContact}</span>
                    </p>
                  </div>

                  {/* Code Input */}
                  <div className="flex gap-2 justify-center mb-6">
                    {code.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => { inputRefs.current[index] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleCodeChange(index, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(index, e)}
                        onPaste={index === 0 ? handlePaste : undefined}
                        disabled={loading}
                        className={`w-12 h-14 text-center text-2xl font-bold rounded-xl border-2 bg-dark-800 transition-all focus:outline-none ${
                          error
                            ? 'border-rose/50 focus:border-rose'
                            : 'border-dark-600 focus:border-purple-500'
                        } text-slate-100 disabled:opacity-50`}
                      />
                    ))}
                  </div>

                  {error && (
                    <p className="text-rose text-sm text-center mb-4">{error}</p>
                  )}

                  {/* Verify Button */}
                  <button
                    onClick={() => handleVerifyCode()}
                    disabled={loading || code.join('').length !== 6}
                    className="btn btn-primary w-full py-3 mb-4 disabled:opacity-50"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <motion.span
                          className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        />
                        Verifying...
                      </span>
                    ) : (
                      'Verify Code'
                    )}
                  </button>

                  {/* Resend */}
                  <div className="text-center">
                    <button
                      onClick={handleResend}
                      disabled={countdown > 0 || sending}
                      className="text-sm text-slate-400 hover:text-slate-200 transition-colors disabled:opacity-50 flex items-center gap-2 mx-auto"
                    >
                      <RefreshCw size={14} className={countdown > 0 ? '' : 'animate-none'} />
                      {countdown > 0
                        ? `Resend code in ${countdown}s`
                        : "Didn't receive the code? Resend"}
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Success State */}
              {success && (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-4"
                >
                  <motion.div
                    className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500 }}
                  >
                    <CheckCircle size={40} className="text-white" />
                  </motion.div>
                  <h2
                    className="text-xl font-bold text-slate-100 mb-2"
                    style={{ fontFamily: 'var(--font-bricolage)' }}
                  >
                    Verified!
                  </h2>
                  <p className="text-slate-400">
                    Your {verificationType} has been verified successfully
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

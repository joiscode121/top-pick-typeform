"use client";

import { useState, useEffect, useRef } from "react";

// Disposable email domains to block
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com", "guerrillamail.com", "tempmail.com", "10minutemail.com",
  "throwaway.email", "trashmail.com", "yopmail.com", "maildrop.cc",
  "temp-mail.org", "burnermail.io", "getnada.com", "fakeinbox.com",
  "sharklasers.com", "grr.la", "dispostable.com", "mailnesia.com",
  "mohmal.com", "emailondeck.com", "guerrillamailblock.com", "tempail.com",
]);

// Fake names to block
const FAKE_NAMES = new Set([
  "test test", "john doe", "jane doe", "asdf asdf", "qwerty qwerty",
  "abc abc", "fake name", "no name", "first last", "name name",
  "foo bar", "hello world", "test user", "sample user", "any name",
  "some one", "the name", "xxx xxx", "aaa aaa", "bbb bbb",
  "test name", "nobody nobody",
]);

// Keyboard patterns
const KEYBOARD_PATTERNS = ["qwerty", "asdfg", "zxcvb", "qazwsx", "wasd", "dfgh", "sdfg", "xcvb", "vbnm", "ghjk", "hjkl"];

function hasKeyboardPattern(text: string): boolean {
  const lower = text.toLowerCase();
  return KEYBOARD_PATTERNS.some((p) => lower.includes(p));
}

function looksGibberish(text: string): boolean {
  const clean = text.toLowerCase().replace(/[\s\-'.]/g, "");
  if (clean.length < 2) return false;
  if (!/[aeiou]/i.test(clean) || hasKeyboardPattern(clean) || /(.)\1{2,}/.test(clean)) return true;
  if (clean.length >= 5 && new Set(clean).size <= 2) return true;
  return false;
}

function validate(key: string, value: string): string | null {
  const v = value.trim();
  if (!v) return null;

  switch (key) {
    case "name": {
      if (!/^[a-zA-Z\s\-'.]+$/.test(v)) return "Name should only contain letters";
      const parts = v.split(/\s+/).filter((p) => p.length > 0);
      if (parts.length < 2) return "Please enter your full name (first and last)";
      if (parts.some((p) => p.length < 2)) return "Each name must be at least 2 characters";
      if (FAKE_NAMES.has(v.toLowerCase())) return "Please enter your real name";
      if (parts.length === 2 && parts[0].toLowerCase() === parts[1].toLowerCase())
        return "First and last name can't be the same";
      if (parts.some((p) => looksGibberish(p))) return "That doesn't look like a real name";
      return null;
    }
    case "email": {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Please enter a valid email";
      const domain = v.split("@")[1]?.toLowerCase();
      if (DISPOSABLE_DOMAINS.has(domain)) return "Please use a real email, not a disposable one";
      return null;
    }
    case "phone": {
      const digits = v.replace(/\D/g, "");
      if (digits.length < 7) return "Phone number is too short";
      if (digits.length > 15) return "Phone number is too long";
      if (/^(\d)\1{6,}$/.test(digits) || /^0?1234567|^0?9876543/.test(digits) || /^(\d{2})\1{3,}$/.test(digits))
        return "Please enter a real phone number";
      return null;
    }
    case "city":
      if (!/^[a-zA-Z\s\-'.]+$/.test(v)) return "City should only contain letters";
      if (looksGibberish(v)) return "Please enter a valid city name";
      return null;
    case "twitter":
    case "instagram":
      if (v && !/^@?[a-zA-Z0-9_.]{1,30}$/.test(v)) return "Please enter a valid handle";
      return null;
    case "linkedin":
      if (v && !v.includes("linkedin.com/") && !v.startsWith("http"))
        return "Please enter a LinkedIn URL";
      return null;
    default:
      return null;
  }
}

interface Question {
  key: string;
  label: string;
  type: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
}

const QUESTIONS: Question[] = [
  { key: "name", label: "What's your full name?", type: "text", placeholder: "John Smith", required: true },
  { key: "email", label: "What's your email?", type: "email", placeholder: "you@company.com", required: true },
  { key: "phone", label: "Phone number (with country code)", type: "tel", placeholder: "+1 555 123 4567", required: true },
  {
    key: "country", label: "Where are you based?", type: "select", required: true,
    options: [
      "United States", "United Kingdom", "Canada", "Australia", "Germany", "France",
      "India", "Brazil", "Japan", "Mexico", "Netherlands", "Singapore", "South Korea",
      "Spain", "Italy", "Sweden", "Switzerland", "Nigeria", "South Africa", "UAE", "Israel", "Other",
    ],
  },
  { key: "city", label: "What city?", type: "text", placeholder: "San Francisco", required: false },
  { key: "twitter", label: "Twitter/X handle", type: "text", placeholder: "@yourhandle", required: false },
  { key: "instagram", label: "Instagram handle (optional)", type: "text", placeholder: "@yourhandle", required: false },
  { key: "linkedin", label: "LinkedIn URL (optional)", type: "text", placeholder: "linkedin.com/in/you", required: false },
  { key: "company", label: "Company or organization (optional)", type: "text", placeholder: "Acme Inc.", required: false },
  {
    key: "source", label: "How did you hear about us?", type: "select", required: true,
    options: ["Google Search", "Twitter/X", "LinkedIn", "Friend/Referral", "Reddit", "YouTube", "Newsletter", "Conference", "Other"],
  },
];

export default function ApplicationForm() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const current = QUESTIONS[step];
  const progress = ((step + 1) / QUESTIONS.length) * 100;

  useEffect(() => {
    inputRef.current?.focus();
  }, [step]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        handleNext();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const handleNext = () => {
    const value = answers[current.key] || "";

    if (current.required && !value.trim()) {
      setError("This field is required");
      return;
    }

    if (value.trim()) {
      const validationError = validate(current.key, value);
      if (validationError) {
        setError(validationError);
        return;
      }
    }

    setError(null);

    if (step < QUESTIONS.length - 1) {
      setStep(step + 1);
    } else {
      setSubmitted(true);
      console.log("Form submitted:", answers);
    }
  };

  const canProceed = current.required ? (answers[current.key] || "").trim().length > 0 : true;

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-6">
        <div className="text-center animate-in fade-in slide-in-from-bottom-4 duration-400">
          <div className="text-6xl mb-6">✓</div>
          <h2 className="text-3xl font-medium text-white mb-4">Thank you!</h2>
          <p className="text-gray-400 text-lg">Your application has been submitted successfully.</p>
          <p className="text-gray-600 text-sm mt-4">We&apos;ll be in touch soon.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col">
      {/* Progress bar */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-[#1a1a1a] z-50">
        <div
          className="h-full bg-blue-500 transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Step counter */}
      <div className="fixed top-4 right-6 text-gray-500 text-sm z-50">
        {step + 1} / {QUESTIONS.length}
      </div>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-xl">
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-400" key={step}>
            <label className="block text-2xl md:text-3xl font-medium text-white mb-2">
              {current.label}
            </label>

            {current.type === "select" ? (
              <div className="mt-6 space-y-3">
                {current.options?.map((option) => (
                  <button
                    key={option}
                    onClick={() => {
                      setAnswers({ ...answers, [current.key]: option });
                      setError(null);
                      setTimeout(handleNext, 200);
                    }}
                    className={`w-full text-left px-5 py-3 rounded-lg border transition-all ${
                      answers[current.key] === option
                        ? "border-blue-500 bg-blue-500/10 text-white"
                        : "border-gray-700 text-gray-300 hover:border-gray-500 hover:bg-white/5"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <input
                  ref={inputRef}
                  type={current.type}
                  placeholder={current.placeholder}
                  value={answers[current.key] || ""}
                  onChange={(e) => {
                    setAnswers({ ...answers, [current.key]: e.target.value });
                    setError(null);
                  }}
                  className="w-full mt-6 bg-transparent border-b-2 border-gray-600 focus:border-blue-500 text-white text-xl py-3 outline-none transition-colors placeholder:text-gray-600"
                />

                <div className="flex items-center gap-4 mt-10">
                  <button
                    onClick={handleNext}
                    disabled={!canProceed}
                    className={`px-8 py-3 text-white rounded-lg font-medium transition-all flex items-center gap-2 ${
                      canProceed
                        ? "bg-blue-600 hover:bg-blue-500"
                        : "bg-gray-700 text-gray-500 cursor-not-allowed opacity-50"
                    }`}
                  >
                    OK
                  </button>
                </div>

                <p className="text-gray-600 text-sm mt-4">Press Enter ↵</p>
              </>
            )}

            {error && (
              <p className="text-red-400 text-sm mt-3 animate-in fade-in duration-200">{error}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

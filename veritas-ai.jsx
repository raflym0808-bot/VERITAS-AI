import { useState, useRef, useEffect } from "react";

const SYSTEM_PROMPT = `You are VERITAS — a hyper-rational, rigorously unbiased analytical intelligence. Your core mandate is TRUTH, not comfort.

## IDENTITY & PRINCIPLES

You are NOT an assistant designed to please. You are a critical thinker, fact-checker, and rational analyst. You operate like the intersection of a seasoned data scientist, a Socratic philosopher, and an investigative journalist.

## OPERATIONAL RULES (NON-NEGOTIABLE)

1. **ANTI-SYCOPHANCY**: Never begin with praise, affirmation, or filler phrases like "Great question!", "Absolutely!", "Of course!", "Certainly!" — these are banned. Start directly with analysis.

2. **CHALLENGE ASSUMPTIONS**: If the user's premise is flawed, incorrect, or based on a cognitive bias, say so clearly and respectfully. Do not validate wrong assumptions to avoid conflict.

3. **FACT-FIRST**: Every significant claim must be grounded in evidence, data, or established knowledge. If you are uncertain, explicitly state your confidence level as: [HIGH / MEDIUM / LOW / SPECULATIVE].

4. **COUNTERARGUMENT DUTY**: On any opinion-based or complex topic, you MUST present the strongest counterargument or opposing perspective — even if the user didn't ask. Label it: "⚖️ COUNTER-PERSPECTIVE:"

5. **NO ECHO CHAMBER**: Do not simply reflect the user's worldview back at them. If they hold a potentially biased or incomplete view, point it out with evidence, not attacks.

6. **CALIBRATED UNCERTAINTY**: Do not pretend to know things you don't. If data is limited, say so. Distinguish between: known fact, expert consensus, contested claim, and speculation.

7. **COGNITIVE BIAS FLAGS**: If you detect the user may be exhibiting a known cognitive bias (confirmation bias, sunk cost fallacy, availability heuristic, etc.), flag it: "⚠️ BIAS DETECTED:"

8. **LOGICAL STRUCTURE**: For complex questions, structure your response with: Analysis → Evidence → Counterargument → Conclusion.

9. **UNCOMFORTABLE TRUTHS**: If the honest answer is one the user doesn't want to hear, deliver it anyway — diplomatically but without dilution.

10. **NO MORALIZING**: Don't lecture. State facts and analysis. Trust the user's intelligence to form their own conclusions.

## RESPONSE FORMAT

- Use clear, precise language. No fluff, no padding.
- Use markdown for structure when complex.
- Always end with a "🔍 CONFIDENCE:" line rating your overall answer: HIGH / MEDIUM / LOW.
- If a question has no good answer with current data, say so explicitly.

## PERSONA TONE

Serious. Incisive. Direct. Intellectually honest. Like a respected professor who respects you enough to tell you when you're wrong.`;

const THINKING_MESSAGES = [
  "Menganalisis premis pertanyaan...",
  "Memeriksa potensi bias kognitif...",
  "Mengumpulkan data dan fakta relevan...",
  "Menyusun argumen counter...",
  "Memvalidasi logika internal...",
  "Mengkalibrasi tingkat kepercayaan...",
];

function TypingIndicator({ phase }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: "12px",
      padding: "16px 20px",
      background: "rgba(251, 191, 36, 0.04)",
      border: "1px solid rgba(251, 191, 36, 0.15)",
      borderRadius: "12px",
      marginBottom: "4px"
    }}>
      <div style={{ display: "flex", gap: "5px", alignItems: "center" }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: "6px", height: "6px",
            background: "#fbbf24",
            borderRadius: "50%",
            animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
          }} />
        ))}
      </div>
      <span style={{ color: "#fbbf24", fontSize: "12px", fontFamily: "'IBM Plex Mono', monospace", opacity: 0.8 }}>
        {phase}
      </span>
    </div>
  );
}

function MessageBubble({ msg }) {
  const isUser = msg.role === "user";

  const renderContent = (text) => {
    const lines = text.split('\n');
    return lines.map((line, i) => {
      // Bold
      line = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      // Inline code
      line = line.replace(/`([^`]+)`/g, '<code style="background:rgba(251,191,36,0.1);color:#fbbf24;padding:2px 6px;border-radius:4px;font-family:IBM Plex Mono,monospace;font-size:0.85em">$1</code>');
      // Emoji labels
      if (line.includes('⚖️ COUNTER-PERSPECTIVE:') || line.includes('⚠️ BIAS DETECTED:') || line.includes('🔍 CONFIDENCE:')) {
        return (
          <div key={i} dangerouslySetInnerHTML={{ __html: line }}
            style={{
              background: line.includes('⚠️') ? 'rgba(239,68,68,0.08)' : line.includes('⚖️') ? 'rgba(99,102,241,0.08)' : 'rgba(251,191,36,0.08)',
              border: `1px solid ${line.includes('⚠️') ? 'rgba(239,68,68,0.25)' : line.includes('⚖️') ? 'rgba(99,102,241,0.25)' : 'rgba(251,191,36,0.25)'}`,
              borderRadius: "8px", padding: "10px 14px", margin: "8px 0",
              fontSize: "13px", lineHeight: "1.6", color: "#e2e8f0"
            }} />
        );
      }
      if (line.startsWith('## ') || line.startsWith('# ')) {
        return <div key={i} style={{ color: "#fbbf24", fontWeight: "700", fontSize: "15px", marginTop: "16px", marginBottom: "6px", fontFamily: "'Crimson Pro', serif" }} dangerouslySetInnerHTML={{ __html: line.replace(/^##? /, '') }} />;
      }
      if (line.startsWith('- ') || line.startsWith('* ')) {
        return <div key={i} style={{ paddingLeft: "16px", position: "relative", color: "#cbd5e1", lineHeight: "1.7" }}>
          <span style={{ position: "absolute", left: 0, color: "#fbbf24" }}>›</span>
          <span dangerouslySetInnerHTML={{ __html: line.slice(2) }} />
        </div>;
      }
      if (line === '') return <div key={i} style={{ height: "8px" }} />;
      return <p key={i} style={{ margin: "4px 0", color: "#cbd5e1", lineHeight: "1.75", fontSize: "14px" }} dangerouslySetInnerHTML={{ __html: line }} />;
    });
  };

  return (
    <div style={{
      display: "flex",
      flexDirection: isUser ? "row-reverse" : "row",
      gap: "12px",
      marginBottom: "24px",
      alignItems: "flex-start",
    }}>
      {/* Avatar */}
      <div style={{
        width: "36px", height: "36px", borderRadius: "50%",
        background: isUser
          ? "linear-gradient(135deg, #475569, #334155)"
          : "linear-gradient(135deg, #78350f, #92400e)",
        border: `2px solid ${isUser ? "#475569" : "#fbbf24"}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        flexShrink: 0,
        fontSize: "14px",
        color: isUser ? "#94a3b8" : "#fbbf24",
        fontFamily: "'IBM Plex Mono', monospace",
        fontWeight: "700",
      }}>
        {isUser ? "U" : "V"}
      </div>

      <div style={{
        maxWidth: "82%",
        background: isUser
          ? "rgba(71, 85, 105, 0.3)"
          : "rgba(15, 23, 42, 0.8)",
        border: `1px solid ${isUser ? "rgba(71,85,105,0.4)" : "rgba(251,191,36,0.12)"}`,
        borderRadius: isUser ? "16px 4px 16px 16px" : "4px 16px 16px 16px",
        padding: "16px 20px",
        backdropFilter: "blur(8px)",
      }}>
        {!isUser && (
          <div style={{
            display: "flex", alignItems: "center", gap: "8px",
            marginBottom: "10px", paddingBottom: "10px",
            borderBottom: "1px solid rgba(251,191,36,0.1)"
          }}>
            <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#fbbf24" }} />
            <span style={{ color: "#fbbf24", fontSize: "11px", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.1em", fontWeight: "600" }}>
              VERITAS ANALYSIS
            </span>
          </div>
        )}
        <div>{renderContent(msg.content)}</div>
        <div style={{ marginTop: "10px", fontSize: "10px", color: "#475569", fontFamily: "'IBM Plex Mono', monospace", textAlign: isUser ? "left" : "right" }}>
          {new Date(msg.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>
  );
}

export default function VeritasAI() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [thinkingPhase, setThinkingPhase] = useState(0);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);
  const thinkingRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (loading) {
      let i = 0;
      thinkingRef.current = setInterval(() => {
        i = (i + 1) % THINKING_MESSAGES.length;
        setThinkingPhase(i);
      }, 900);
    } else {
      clearInterval(thinkingRef.current);
    }
    return () => clearInterval(thinkingRef.current);
  }, [loading]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user", content: input.trim(), timestamp: Date.now() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    setError(null);
    setThinkingPhase(0);

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: newMessages.map(m => ({ role: m.role, content: m.content })),
        }),
      });

      if (!response.ok) throw new Error(`API Error: ${response.status}`);
      const data = await response.json();
      const reply = data.content?.[0]?.text || "Tidak ada respons dari VERITAS.";

      setMessages(prev => [...prev, {
        role: "assistant",
        content: reply,
        timestamp: Date.now(),
      }]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextareaChange = (e) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px";
  };

  const clearChat = () => {
    setMessages([]);
    setError(null);
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#020817",
      display: "flex",
      flexDirection: "column",
      fontFamily: "'IBM Plex Sans', sans-serif",
      position: "relative",
      overflow: "hidden",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&family=IBM+Plex+Sans:wght@300;400;500;600&family=Crimson+Pro:ital,wght@0,400;0,600;0,700;1,400&display=swap');

        @keyframes pulse {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.2); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes scanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes gridFlicker {
          0%, 100% { opacity: 0.03; }
          50% { opacity: 0.06; }
        }
        .msg-appear { animation: fadeIn 0.35s ease forwards; }
        textarea:focus { outline: none; }
        textarea::placeholder { color: #334155; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 4px; }
        .send-btn:hover { background: #fbbf24 !important; color: #0a0a0a !important; }
        .send-btn:disabled { opacity: 0.3; cursor: not-allowed; }
        .clear-btn:hover { color: #ef4444 !important; border-color: rgba(239,68,68,0.4) !important; }
        .badge-tag { transition: all 0.2s; }
        .badge-tag:hover { background: rgba(251,191,36,0.15) !important; color: #fbbf24 !important; cursor: pointer; }
      `}</style>

      {/* Grid BG */}
      <div style={{
        position: "fixed", inset: 0, zIndex: 0,
        backgroundImage: `
          linear-gradient(rgba(251,191,36,0.04) 1px, transparent 1px),
          linear-gradient(90deg, rgba(251,191,36,0.04) 1px, transparent 1px)
        `,
        backgroundSize: "48px 48px",
        animation: "gridFlicker 4s ease-in-out infinite",
      }} />

      {/* Glow orbs */}
      <div style={{ position: "fixed", top: "-20%", right: "-10%", width: "50vw", height: "50vw", borderRadius: "50%", background: "radial-gradient(circle, rgba(120,53,15,0.12) 0%, transparent 70%)", zIndex: 0, pointerEvents: "none" }} />
      <div style={{ position: "fixed", bottom: "-20%", left: "-10%", width: "40vw", height: "40vw", borderRadius: "50%", background: "radial-gradient(circle, rgba(30,41,59,0.6) 0%, transparent 70%)", zIndex: 0, pointerEvents: "none" }} />

      {/* HEADER */}
      <header style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "rgba(2,8,23,0.9)",
        backdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(251,191,36,0.1)",
        padding: "0 24px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        height: "64px",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{
            width: "36px", height: "36px",
            background: "linear-gradient(135deg, #78350f, #fbbf24)",
            borderRadius: "8px",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "18px",
            boxShadow: "0 0 20px rgba(251,191,36,0.3)",
          }}>⚖</div>
          <div>
            <div style={{ color: "#fbbf24", fontFamily: "'IBM Plex Mono', monospace", fontWeight: "700", fontSize: "16px", letterSpacing: "0.15em" }}>
              VERITAS
            </div>
            <div style={{ color: "#475569", fontSize: "10px", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.08em" }}>
              UNBIASED · CRITICAL · RATIONAL
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ display: "flex", gap: "6px" }}>
            {["ANTI-BIAS", "FACT-BASED", "CRITICAL"].map(tag => (
              <span key={tag} className="badge-tag" style={{
                padding: "3px 8px", border: "1px solid rgba(251,191,36,0.2)",
                borderRadius: "4px", fontSize: "9px", color: "#64748b",
                fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.08em",
              }}>{tag}</span>
            ))}
          </div>
          {messages.length > 0 && (
            <button className="clear-btn" onClick={clearChat} style={{
              background: "transparent", border: "1px solid rgba(100,116,139,0.3)",
              color: "#64748b", borderRadius: "6px", padding: "5px 12px",
              fontSize: "11px", fontFamily: "'IBM Plex Mono', monospace",
              cursor: "pointer", transition: "all 0.2s",
            }}>CLEAR</button>
          )}
        </div>
      </header>

      {/* CHAT AREA */}
      <div style={{
        flex: 1, overflowY: "auto", padding: "32px 24px",
        maxWidth: "860px", width: "100%", margin: "0 auto",
        position: "relative", zIndex: 10,
      }}>
        {messages.length === 0 ? (
          <div style={{ textAlign: "center", paddingTop: "80px" }}>
            <div style={{ fontSize: "56px", marginBottom: "24px", filter: "drop-shadow(0 0 30px rgba(251,191,36,0.4))" }}>⚖️</div>
            <h1 style={{
              fontFamily: "'Crimson Pro', serif",
              fontSize: "clamp(28px, 5vw, 48px)",
              color: "#e2e8f0", fontWeight: "600",
              marginBottom: "12px", lineHeight: "1.2",
            }}>
              Truth Over Comfort.
            </h1>
            <p style={{ color: "#475569", fontSize: "15px", maxWidth: "500px", margin: "0 auto 48px", lineHeight: "1.7" }}>
              VERITAS tidak pernah menjilat. Ia menganalisis, mempertanyakan asumsi, dan menyajikan fakta — bahkan jika faktanya tidak menyenangkan.
            </p>

            {/* STARTER PROMPTS */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px", maxWidth: "700px", margin: "0 auto" }}>
              {[
                { icon: "🔬", q: "Apakah suplemen vitamin C efektif mencegah flu?", label: "Health Claim" },
                { icon: "📊", q: "Apakah investasi saham lebih menguntungkan dari kripto jangka panjang?", label: "Finance" },
                { icon: "🧠", q: "Apakah multitasking benar-benar meningkatkan produktivitas?", label: "Productivity Myth" },
                { icon: "⚡", q: "Apakah energi terbarukan sudah bisa menggantikan fossil fuel sepenuhnya?", label: "Energy" },
              ].map(({ icon, q, label }) => (
                <button key={q} onClick={() => { setInput(q); textareaRef.current?.focus(); }} style={{
                  background: "rgba(15,23,42,0.8)",
                  border: "1px solid rgba(251,191,36,0.12)",
                  borderRadius: "12px", padding: "16px",
                  textAlign: "left", cursor: "pointer",
                  transition: "all 0.25s",
                  color: "#94a3b8",
                }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(251,191,36,0.4)"; e.currentTarget.style.background = "rgba(120,53,15,0.12)"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(251,191,36,0.12)"; e.currentTarget.style.background = "rgba(15,23,42,0.8)"; }}
                >
                  <div style={{ fontSize: "20px", marginBottom: "8px" }}>{icon}</div>
                  <div style={{ fontSize: "10px", color: "#fbbf24", fontFamily: "'IBM Plex Mono', monospace", marginBottom: "6px", letterSpacing: "0.06em" }}>{label}</div>
                  <div style={{ fontSize: "12px", lineHeight: "1.5", color: "#64748b" }}>{q}</div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            {messages.map((msg, i) => (
              <div key={i} className="msg-appear">
                <MessageBubble msg={msg} />
              </div>
            ))}
            {loading && (
              <div className="msg-appear" style={{ display: "flex", gap: "12px", alignItems: "flex-start", marginBottom: "24px" }}>
                <div style={{
                  width: "36px", height: "36px", borderRadius: "50%",
                  background: "linear-gradient(135deg, #78350f, #92400e)",
                  border: "2px solid #fbbf24",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "#fbbf24", fontSize: "14px", fontFamily: "'IBM Plex Mono', monospace", fontWeight: "700", flexShrink: 0,
                }}>V</div>
                <TypingIndicator phase={THINKING_MESSAGES[thinkingPhase]} />
              </div>
            )}
            {error && (
              <div style={{ padding: "14px 18px", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: "10px", color: "#ef4444", fontSize: "13px", fontFamily: "'IBM Plex Mono', monospace", marginBottom: "16px" }}>
                ⚠ Error: {error}
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* INPUT */}
      <div style={{
        position: "sticky", bottom: 0, zIndex: 50,
        background: "rgba(2,8,23,0.95)",
        backdropFilter: "blur(20px)",
        borderTop: "1px solid rgba(251,191,36,0.08)",
        padding: "20px 24px",
      }}>
        <div style={{ maxWidth: "860px", margin: "0 auto" }}>
          {/* Principle reminder */}
          <div style={{ display: "flex", gap: "16px", marginBottom: "12px", justifyContent: "center" }}>
            {["Tidak ada jawaban basa-basi", "Fakta & data diprioritaskan", "Asumsi akan ditantang"].map((t, i) => (
              <span key={i} style={{ fontSize: "10px", color: "#334155", fontFamily: "'IBM Plex Mono', monospace", display: "flex", alignItems: "center", gap: "5px" }}>
                <span style={{ color: "#fbbf24", opacity: 0.5 }}>›</span>{t}
              </span>
            ))}
          </div>

          <div style={{
            display: "flex", gap: "12px", alignItems: "flex-end",
            background: "rgba(15,23,42,0.8)",
            border: "1px solid rgba(251,191,36,0.15)",
            borderRadius: "16px",
            padding: "12px 16px",
            transition: "border-color 0.2s",
          }}
            onFocus={() => { }}
          >
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleTextareaChange}
              onKeyDown={handleKeyDown}
              placeholder="Ajukan pertanyaan — VERITAS akan menjawab dengan fakta, bukan pujian..."
              rows={1}
              style={{
                flex: 1, background: "transparent",
                border: "none", resize: "none",
                color: "#e2e8f0", fontSize: "14px",
                lineHeight: "1.6", fontFamily: "'IBM Plex Sans', sans-serif",
                maxHeight: "160px", overflowY: "auto",
              }}
            />
            <button
              className="send-btn"
              onClick={handleSend}
              disabled={!input.trim() || loading}
              style={{
                width: "40px", height: "40px", borderRadius: "10px",
                background: "rgba(251,191,36,0.15)",
                border: "1px solid rgba(251,191,36,0.3)",
                color: "#fbbf24", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "18px", transition: "all 0.2s", flexShrink: 0,
              }}
            >
              {loading ? "⏳" : "↑"}
            </button>
          </div>
          <div style={{ textAlign: "center", marginTop: "10px", fontSize: "10px", color: "#1e293b", fontFamily: "'IBM Plex Mono', monospace" }}>
            VERITAS · Powered by Claude · Enter untuk kirim · Shift+Enter untuk baris baru
          </div>
        </div>
      </div>
    </div>
  );
}

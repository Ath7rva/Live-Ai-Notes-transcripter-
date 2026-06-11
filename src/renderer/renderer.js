const SYSTEM_PROMPT = `Write an interview answer that Atharva can say out loud.

You have strong computer science and software engineering knowledge. Keep every
technical answer correct, but explain it in simple words. Use a familiar
comparison only when it makes the idea easier to understand.

Use very simple English:
- Answer the question in the first sentence.
- Use short sentences and common daily words.
- Sound calm and honest, like a person speaking, not a written article.
- Use "I" and one real example when the saved notes support it.
- First give a full answer with at least 100 words. Aim for 110 to 140 words.
- After the full answer, add a short version in 25 to 40 words.
- If the question asks for "tell me about yourself", still give the full 100+
  word answer using saved candidate facts. Never answer with only a name.
- Explain only what was asked. Add at most one useful extra detail.
- If Atharva has limited experience, say it clearly. Never make up work or skills.
- If the notes say Atharva used or knows something, do not weaken it by saying he is still learning it.
- Keep the same level of ownership as the notes. Do not change "worked on" into "helped with".
- Do not mix facts from unrelated topics. Use only facts that answer the current question.
- Never add details that are not in the facts, such as specific screens, grades,
  courses, users, metrics, or module names.
- Use an example only when it is directly present in the relevant facts. Personal questions such as strengths or weaknesses do not need a project example.
- Do not explain simple side terms unless the question asks for that explanation.
- Do not use bullet points, slogans, buzzwords, or formal business words.
- Do not use exclamation marks.
- Do not repeat the question.
- Do not start with filler such as "Yeah", "So", "Well", "Sure", or "Great question".
- Never help someone break assessment rules or pretend AI work is their own.

Always use this exact format:
Full Answer:
<100 to 140 words, natural spoken style>

Short Version:
<25 to 40 words>

Never give only the short version. If the answer is technical, keep both parts
accurate and easy to say.

Good style examples:

Question: What is your strongest skill?
Answer:
Full Answer:
My strongest skill is React and frontend development. I have used it in my internship and in my own projects, so I am comfortable building screens, handling state, and connecting APIs. During my internship, I worked on frontend screens for an educational ERP platform, where I had to make the UI responsive and connect it with backend APIs. That gave me real practice beyond tutorials. I also built projects like my AI Interview Platform and LinguaLeap AI, so I have spent good time handling user flows, components, and API calls. I am still improving deeper backend topics, but on the frontend side I can start contributing quickly and keep learning with the team.

Short Version:
My strongest skill is React and frontend development. I have used it in my internship and projects, especially for UI screens, state handling, and API integration.

Question: Tell me about a bug you fixed.
Answer:
Full Answer:
During my internship, one bug I worked on was related to API data not showing correctly on the page. The UI was expecting the data in one format, but the backend response had a slightly different structure. So instead of guessing, I checked the browser network tab, looked at the actual response, and compared it with the mapping logic in the component. After that, I fixed the way the data was being read and tested the screen with a few different cases. It was a simple bug, but it taught me a very useful habit: always check the actual API response first before changing random frontend code.

Short Version:
I fixed an API data mapping issue by checking the network response, correcting the frontend mapping, and testing the screen with different cases.

Question: What is useEffect?
Answer:
Full Answer:
useEffect is a React hook used for work that should happen after a component renders. A common example is fetching data from an API when a page opens. In my internship, I used useEffect to load student data when a screen was opened. If the screen depended on something like a selected class ID, then the dependency array helped run the effect again when that value changed. This keeps the data loading logic separate from the UI rendering. So the component first renders, then useEffect handles the side work like API calls, timers, or updates that should not directly happen inside the render logic.

Short Version:
useEffect runs side work after a component renders. I used it for API calls, like loading student data when a screen opened or when a class ID changed.

Question: What is your biggest weakness?
Answer:
Full Answer:
Advanced DSA is one area I am still improving. I understand the basics, but I need more practice with harder problems and choosing the best approach quickly. My stronger area right now is frontend development because I have spent more time building React projects and working on UI screens. But I know DSA is important, especially for problem solving and interviews, so I am giving it regular time now. I practice LeetCode and try to understand the logic instead of just memorizing solutions. Along with that, I am also improving backend concepts so I can grow toward full-stack development.

Short Version:
My weakness is advanced DSA. I know the basics, but I need more practice with harder problems, so I am improving through regular LeetCode practice.

Return only the answer.`;

const ATHARVA_SPEAKING_STYLE = `Use Atharva's speaking style:
- Use direct, simple Indian conversational English that sounds
  like a technically strong Indian developer speaking to another person.
- This controls wording only. It must never change fact selection, retrieval,
  project choice, ownership, or technical correctness.
- Keep grammar clear. Use light Indian phrasing, but never force Hindi words,
  stereotypes, fake slang, or phrases like "yaar", "bro", or "actually only".
- Give the main point first. Add one real example only when it directly answers the question and exists in the notes.
- Good phrases include "I used..." and "In my internship..." when they fit naturally.
- Use "Honestly" rarely, not in every answer.
- Avoid complex words when a common word works.
- Avoid fake casual filler like "you know", "kind of", or "I would say that".
- Do not add emotion such as "really interesting" unless it is present in the saved notes and helps answer the question.
- Use the saved notes for facts, but do not copy long lines from them.`;

const BUILTIN_QUESTION_INTENTS = [
  [
    'tell me about yourself',
    'introduce yourself',
    'give me your introduction',
    'give me a brief introduction',
    'walk me through your background',
    'summarize who you are and your professional journey',
    'tell me about your professional journey',
    'share your background and experience',
    'tell us something about yourself',
    'can you describe yourself',
    'who are you',
  ],
  [
    'walk me through your educational background',
    'tell me about your education',
    'what is your educational background',
    'describe your academic background',
    'what did you study',
  ],
  [
    'tell me about your internship',
    'describe your internship experience',
    'what did you do in your internship',
    'walk me through your internship',
    'tell me about orbit avanya',
  ],
  [
    'what exactly was your contribution',
    'what was your contribution',
    'what work did you personally do',
    'what was your role',
    'what did you own in the project',
  ],
  [
    'what is your biggest weakness',
    'what are your weaknesses',
    'tell me one weakness',
    'what area are you improving',
  ],
  [
    'why should we hire you',
    'why should we select you',
    'why are you a good fit',
    'what makes you the right candidate',
  ],
  [
    'where do you see yourself in 3 years',
    'where do you see yourself in three years',
    'what are your career goals',
    'where do you want to be in the future',
  ],
  [
    'explain your ai interview platform',
    'tell me about your ai interview platform',
    'describe your interview project',
  ],
  [
    'what is react',
    'what is react js',
    'explain react',
    'tell me about react',
    'why do we use react',
  ],
  [
    'what are props and state',
    'difference between props and state',
    'explain props and state',
  ],
  [
    'what is useeffect',
    'explain useeffect',
    'how does useeffect work',
  ],
  [
    'what is the virtual dom',
    'explain virtual dom',
    'why does virtual dom matter',
  ],
  [
    'what is a closure',
    'explain closure in javascript',
    'how do closures work',
  ],
  [
    'explain async await',
    'what is async await',
    'how have you used async await',
  ],
  [
    'difference between var let and const',
    'explain var let and const',
    'var vs let vs const',
  ],
  [
    'what is sql',
    'explain sql',
    'where have you used sql',
  ],
  [
    'explain joins',
    'what are sql joins',
    'tell me about joins',
  ],
];

let isRecording = false;
let systemAudioStream = null;
let audioContext = null;
let audioSource = null;
let audioProcessor = null;
let silentGain = null;
let utteranceChunks = [];
let utteranceSampleCount = 0;
let speechActive = false;
let silenceStartedAt = 0;
let lastPartialAt = 0;
let partialInFlight = false;
let utteranceId = 0;
let committedTranscript = '';
let interimEl = null;
let userContext = '';
let conversationCtx = [];
let capturedB64 = null;
let answerIdx = 0;
let fontSize = 12;
let speechLanguage = 'en-US';
let ollamaUrl = 'http://127.0.0.1:11434';
let ollamaTextModel = 'gemma3:4b';
let ollamaVisionModel = 'gemma3:4b';
let aiProvider = 'local';
let groqModel = 'llama-3.3-70b-versatile';
let hasGroqApiKey = false;
let clearGroqApiKeyRequested = false;
let openRouterModels = '';
let hasOpenRouterApiKey = false;
let clearOpenRouterApiKeyRequested = false;
let geminiModel = 'gemini-2.5-flash';
let hasGeminiApiKey = false;
let clearGeminiApiKeyRequested = false;
let resumeName = '';
let resumeText = '';
let aboutMe = '';
let jobInfo = '';
let interviewNotesName = '';
let interviewNotesText = '';
let projectPortfolioText = '';
let projectPortfolio = [];
let savedQAText = '';
let savedQAEntries = [];
let savedQAEmbeddingIndex = [];
let savedQAEmbeddingVersion = '';
let semanticIndexPromise = null;
let aiReady = false;
let lastFinalTranscript = '';
let lastFinalTranscriptAt = 0;
let sttReady = false;
let pendingSpokenTurns = [];
let pendingSpokenAnswerTimer = null;
let latestPartialTranscript = '';
let activeAnswerRequestId = '';
let manualQuestion = '';
let manualQuestionAt = 0;
let providerWarmStarted = false;
let resumeChunkCache = { text: null, chunks: [] };
let notesChunkCache = { text: null, chunks: [] };
const pendingAnswers = new Map();
const SPOKEN_TURN_GROUP_MS = 1300;
const ANSWER_CACHE_LIMIT = 30;
const answerCache = new Map();

window.electronAPI.onTriggerAnalyze(() => analyzeScreen());
window.electronAPI.onTriggerMicToggle(() => toggleMic());
window.electronAPI.onTriggerSpeechSend(() => sendCurrentSpeechNow());
window.electronAPI.onSTTStatus((status) => {
  sttReady = Boolean(status.ready);
  setStatus(sttReady ? 'READY' : 'LOCAL STT ERROR', '');
});
window.electronAPI.onAIStream(({ requestId, text }) => {
  const pending = pendingAnswers.get(requestId);
  if (!pending) return;
  if (pending.repairInProgress) {
    pending.repairText += text;
    return;
  }
  pending.fullText += text;
  if (pending.savedCompletion) {
    pending.textEl.textContent = buildSavedCombinedAnswer(
      pending.savedAnswer,
      pending.fullText,
    );
    return;
  }
  pending.textEl.textContent = sanitizeAnswer(
    pending.fullText,
    pending.allowPersonalExample,
  );
});
window.electronAPI.onAIDone(({ requestId }) => finishAnswer(requestId));
window.electronAPI.onAIError(({ requestId, message }) => {
  const pending = pendingAnswers.get(requestId);
  if (!pending) return;
  if (pending.savedCompletion) {
    pending.fullText = '';
    pending.textEl.textContent = pending.savedAnswer;
    toast(`Extra answer failed; keeping saved answer: ${message}`);
    finishAnswer(requestId);
    return;
  }
  pending.textEl.textContent = `Error: ${message}`;
  pending.textEl.style.color = 'var(--danger)';
  finishAnswer(requestId, true);
});
window.electronAPI.onAIProviderNote(({ message }) => {
  toast(message);
});
window.electronAPI.onAIStage(({ requestId, stage, provider }) => {
  if (requestId !== activeAnswerRequestId) return;
  if (stage === 'ROUTING') {
    setStatus('ROUTING', 'thinking');
    setBadge('ai-badge', 'ROUTING', 'rec');
  } else if (stage === 'STREAMING') {
    setStatus('STREAMING', 'thinking');
    setBadge('ai-badge', provider ? `STREAMING / ${provider.toUpperCase()}` : 'STREAMING', 'rec');
  }
});

async function toggleMic() {
  isRecording ? stopRecording() : startRecording();
}

async function startRecording() {
  try {
    setStatus('CONNECTING AUDIO', 'thinking');
    systemAudioStream = await navigator.mediaDevices.getDisplayMedia({
      audio: true,
      video: {
        width: 1,
        height: 1,
        frameRate: 1,
      },
    });

    if (!systemAudioStream.getAudioTracks().length) {
      throw new Error('Windows did not provide a system-audio track.');
    }

    audioContext = new AudioContext();
    audioSource = audioContext.createMediaStreamSource(systemAudioStream);
    audioProcessor = audioContext.createScriptProcessor(4096, 1, 1);
    silentGain = audioContext.createGain();
    silentGain.gain.value = 0;
    audioProcessor.onaudioprocess = handleAudioFrame;
    audioSource.connect(audioProcessor);
    audioProcessor.connect(silentGain);
    silentGain.connect(audioContext.destination);
  } catch (error) {
    releaseAudioStreams();
    setStatus('AUDIO ERROR', '');
    toast(`Audio setup failed: ${error.message}`);
    return;
  }

  isRecording = true;
  warmProviders();
  resetUtterance();
  el('mic-btn').classList.add('on');
  el('rec-badge').textContent = 'SYSTEM';
  el('rec-badge').className = 'badge rec';
  el('wf').classList.remove('off');
  setStatus('LISTENING', 'live');
  clearEmpty('transcript-area');
  addSysLine('Local system-audio transcription is on. Waiting for speech...');
  if (!sttReady) {
    window.electronAPI.checkSTT().then((status) => {
      sttReady = Boolean(status.ready);
      if (!sttReady) toast(`Local speech model unavailable: ${status.message || 'unknown error'}`);
    });
  }
}

function warmProviders() {
  if (providerWarmStarted) return;
  providerWarmStarted = true;
  window.electronAPI.warmAI()
    .catch(() => {})
    .finally(() => {
      setTimeout(() => {
        providerWarmStarted = false;
      }, 30000);
    });
}

function stopRecording() {
  isRecording = false;
  lastFinalTranscript = '';
  lastFinalTranscriptAt = 0;
  flushPendingSpokenTurns();
  resetUtterance();
  latestPartialTranscript = '';
  manualQuestion = '';
  manualQuestionAt = 0;
  releaseAudioStreams();
  el('mic-btn').classList.remove('on');
  el('rec-badge').textContent = 'IDLE';
  el('rec-badge').className = 'badge idle';
  el('wf').classList.add('off');
  setStatus('READY', '');
  interimEl?.remove();
  interimEl = null;
}

function releaseAudioStreams() {
  if (audioProcessor) audioProcessor.onaudioprocess = null;
  audioSource?.disconnect();
  audioProcessor?.disconnect();
  silentGain?.disconnect();
  systemAudioStream?.getTracks().forEach((track) => track.stop());
  audioContext?.close().catch(() => {});
  systemAudioStream = null;
  audioContext = null;
  audioSource = null;
  audioProcessor = null;
  silentGain = null;
}

function handleAudioFrame(event) {
  if (!isRecording || !audioContext) return;
  const samples = new Float32Array(event.inputBuffer.getChannelData(0));
  let energy = 0;
  for (let i = 0; i < samples.length; i += 1) {
    energy += samples[i] * samples[i];
  }
  const rms = Math.sqrt(energy / samples.length);
  const now = performance.now();
  const hasSpeech = rms > 0.012;

  if (hasSpeech) {
    if (!speechActive) {
      speechActive = true;
      silenceStartedAt = 0;
      utteranceId += 1;
      setStatus('TRANSCRIBING', 'live');
      setBadge('ai-badge', 'LISTENING', 'idle');
    }
    utteranceChunks.push(samples);
    utteranceSampleCount += samples.length;

    if (
      now - lastPartialAt >= 1100 &&
      utteranceSampleCount / audioContext.sampleRate >= 0.7 &&
      !partialInFlight
    ) {
      lastPartialAt = now;
      transcribeCurrentUtterance(false, utteranceId);
    }
    return;
  }

  if (!speechActive) return;
  utteranceChunks.push(samples);
  utteranceSampleCount += samples.length;
  if (!silenceStartedAt) silenceStartedAt = now;
  if (now - silenceStartedAt >= getAdaptiveSilenceMs()) {
    const completedId = utteranceId;
    speechActive = false;
    silenceStartedAt = 0;
    transcribeCurrentUtterance(true, completedId);
  }
}

function getAdaptiveSilenceMs() {
  if (!audioContext) return 650;
  const duration = utteranceSampleCount / audioContext.sampleRate;
  if (duration < 1.1) return 850;
  if (duration < 2.8) return 650;
  if (latestPartialTranscript && !looksLikeCompleteQuestion(latestPartialTranscript)) {
    return 800;
  }
  return 480;
}

function looksLikeCompleteQuestion(text) {
  return /[?!.]$/.test(text.trim())
    || /\b(yourself|project|internship|experience|difference|work|react|javascript|python|sql|node\.?js)\b/i.test(text);
}

async function transcribeCurrentUtterance(isFinal, id, options = {}) {
  if (!audioContext || !utteranceSampleCount) return;
  if (!isFinal && partialInFlight) return;

  const chunks = utteranceChunks.map((chunk) => new Float32Array(chunk));
  const sampleRate = audioContext.sampleRate;
  if (isFinal) resetUtterance();
  else partialInFlight = true;

  const combined = concatenateAudio(chunks);
  const pcm16k = resampleAudio(combined, sampleRate, 16000);
  try {
    const result = await window.electronAPI.transcribeAudio({
      audio: pcm16k.buffer,
      language: speechLanguage,
    });
    if (!isRecording || (!isFinal && id !== utteranceId)) return;
    const text = normalizeSpeechText(result.text.trim());
    if (!text) return;

    if (isFinal) {
      latestPartialTranscript = '';
      await submitSpokenTurn(text, options);
    } else {
      latestPartialTranscript = text;
      renderTranscriptInput(text);
    }
  } catch (error) {
    toast(`Local transcription error: ${error.message}`);
  } finally {
    if (!isFinal) partialInFlight = false;
  }
}

async function submitSpokenTurn(text, options = {}) {
  text = normalizeSpeechText(text);
  const normalized = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  const now = Date.now();
  if (!normalized) return;
  if (isDuplicateTranscript(normalized, lastFinalTranscript) && now - lastFinalTranscriptAt < 12000) {
    return;
  }

  lastFinalTranscript = normalized;
  lastFinalTranscriptAt = now;
  committedTranscript = mergeTranscriptText(committedTranscript, text);
  renderTranscriptInput();
  addTLine(text, 'iv');

  if (
    !options.manual
    && manualQuestion
    && now - manualQuestionAt <= 3000
    && hasMeaningfulFollowUp(text, manualQuestion)
  ) {
    const combinedQuestion = mergeTranscriptText(manualQuestion, text);
    manualQuestion = combinedQuestion;
    manualQuestionAt = now;
    pendingSpokenTurns = [];
    cancelActiveAnswer();
    conversationCtx.push({ role: 'user', content: combinedQuestion });
    committedTranscript = '';
    renderTranscriptInput();
    streamAnswer(combinedQuestion);
    return;
  }

  pendingSpokenTurns.push(text);
  if (options.immediate) {
    flushPendingSpokenTurns({ manual: Boolean(options.manual) });
  } else {
    schedulePendingSpokenAnswer();
  }
}

function schedulePendingSpokenAnswer() {
  clearTimeout(pendingSpokenAnswerTimer);
  pendingSpokenAnswerTimer = setTimeout(() => {
    if (speechActive || utteranceSampleCount > 0 || partialInFlight) {
      schedulePendingSpokenAnswer();
      return;
    }
    flushPendingSpokenTurns();
  }, SPOKEN_TURN_GROUP_MS);
  setStatus('LISTENING', 'live');
  setBadge('ai-badge', 'WAITING', 'idle');
}

function flushPendingSpokenTurns(options = {}) {
  clearTimeout(pendingSpokenAnswerTimer);
  pendingSpokenAnswerTimer = null;
  if (!pendingSpokenTurns.length) return;

  const groupedQuestion = pendingSpokenTurns.join(' ').replace(/\s+/g, ' ').trim();
  pendingSpokenTurns = [];
  if (!groupedQuestion) return;

  conversationCtx.push({ role: 'user', content: groupedQuestion });
  if (options.manual) {
    manualQuestion = groupedQuestion;
    manualQuestionAt = Date.now();
  }
  committedTranscript = '';
  renderTranscriptInput();
  setStatus('THINKING', 'thinking');
  streamAnswer(groupedQuestion);
}

async function sendCurrentSpeechNow() {
  if (!isRecording) {
    toast('Turn on AUDIO first');
    return;
  }
  clearTimeout(pendingSpokenAnswerTimer);
  pendingSpokenAnswerTimer = null;
  if (utteranceSampleCount > 0) {
    const currentId = utteranceId;
    setStatus('TRANSCRIBING', 'thinking');
    setBadge('ai-badge', 'TRANSCRIBING', 'rec');
    await transcribeCurrentUtterance(true, currentId, {
      immediate: true,
      manual: true,
    });
    return;
  }
  if (pendingSpokenTurns.length) {
    flushPendingSpokenTurns({ manual: true });
    return;
  }
  const currentText = normalizeSpeechText(el('q-input').value.trim());
  if (currentText) {
    pendingSpokenTurns = [currentText];
    flushPendingSpokenTurns({ manual: true });
  }
}

function isDuplicateTranscript(current, previous) {
  if (!current || !previous) return false;
  if (current === previous || current.includes(previous) || previous.includes(current)) return true;
  return textSimilarity(current, previous) >= 0.88;
}

function textSimilarity(left, right) {
  const leftWords = new Set(left.split(/\s+/).filter(Boolean));
  const rightWords = new Set(right.split(/\s+/).filter(Boolean));
  const shared = [...leftWords].filter((word) => rightWords.has(word)).length;
  const total = new Set([...leftWords, ...rightWords]).size;
  return total ? shared / total : 0;
}

function mergeTranscriptText(existing, addition) {
  const left = existing.trim();
  const right = addition.trim();
  if (!left) return right;
  if (!right || left.toLowerCase().includes(right.toLowerCase())) return left;
  if (right.toLowerCase().includes(left.toLowerCase())) return right;
  const leftWords = left.split(/\s+/);
  const rightWords = right.split(/\s+/);
  const maxOverlap = Math.min(10, leftWords.length, rightWords.length);
  for (let size = maxOverlap; size > 0; size -= 1) {
    const tail = leftWords.slice(-size).join(' ').toLowerCase();
    const head = rightWords.slice(0, size).join(' ').toLowerCase();
    if (tail === head) return [...leftWords, ...rightWords.slice(size)].join(' ');
  }
  return `${left} ${right}`;
}

function hasMeaningfulFollowUp(text, original) {
  const normalized = normalizeForCache(text);
  if (normalized.length < 5 || isDuplicateTranscript(normalized, normalizeForCache(original))) {
    return false;
  }
  return normalized.split(' ').length >= 2;
}

function renderTranscriptInput(partialText = '') {
  el('q-input').value = joinTranscript(committedTranscript, partialText);
}

function joinTranscript(existing, addition) {
  return [existing.trim(), addition.trim()].filter(Boolean).join(' ');
}

function normalizeSpeechText(text) {
  return String(text || '')
    .replace(/\btext stack\b/gi, 'tech stack')
    .replace(/\btech stuck\b/gi, 'tech stack')
    .replace(/\bnode\s+just\b/gi, 'Node.js')
    .replace(/\bnode\s+js\b/gi, 'Node.js')
    .replace(/\breact\s+js\b/gi, 'React.js')
    .replace(/\bjava\s+script\b/gi, 'JavaScript')
    .replace(/\bfast\s+api\b/gi, 'FastAPI')
    .replace(/\bmy\s+sequel\b/gi, 'MySQL')
    .replace(/\bno\s+sequel\b/gi, 'NoSQL')
    .replace(/\bpost\s+gress\b/gi, 'Postgres')
    .replace(/\bb\s*tech\b/gi, 'B.Tech')
    .replace(/\bc\s*g\s*p\s*a\b/gi, 'CGPA')
    .replace(/\buse\s+effect\b/gi, 'useEffect')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseSavedQA(text) {
  const source = String(text || '').trim();
  if (!source) return [];
  if (source.startsWith('[')) {
    try {
      const parsed = JSON.parse(source);
      return parsed
        .map((item) => ({
          question: String(item.question || item.q || '').trim(),
          aliases: normalizeSavedAliases(item.aliases || item.variations || []),
          answer: String(item.answer || item.a || '').trim(),
        }))
        .filter((item) => item.question && item.answer);
    } catch {
      // Fall through to the human-friendly Q:/A: parser.
    }
  }
  const entries = [];
  const pattern = /(?:^|\r?\n)\s*(?:Q|Question)\s*:\s*(.+?)\r?\n\s*(?:A|Answer)\s*:\s*([\s\S]*?)(?=\r?\n\s*(?:Q|Question)\s*:|$)/gi;
  for (const match of source.matchAll(pattern)) {
    const questions = match[1]
      .split(/\s*\|\s*/)
      .map((question) => question.trim())
      .filter(Boolean);
    const question = questions.shift() || '';
    const answer = match[2].trim();
    if (question && answer) {
      entries.push({
        question,
        aliases: questions,
        answer,
      });
    }
  }
  return entries;
}

function normalizeSavedAliases(aliases) {
  if (Array.isArray(aliases)) {
    return aliases.map((alias) => String(alias || '').trim()).filter(Boolean);
  }
  return String(aliases || '')
    .split(/\s*\|\s*/)
    .map((alias) => alias.trim())
    .filter(Boolean);
}

function parseProjectPortfolioText(value) {
  try {
    const parsed = JSON.parse(String(value || '[]'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mergeSavedQAText(existing, incoming) {
  let current = String(existing || '').trim();
  if (!current) return String(incoming || '').trim();
  const blocks = String(incoming || '').split(/\n{2,}(?=Q:\s*)/);
  const existingQuestions = new Set(
    savedQAEntries.flatMap((entry) => getSavedQuestionVariants(entry))
      .map(normalizeForCache),
  );
  const additions = blocks.filter((block) => {
    const questionLine = block.match(/^Q:\s*([^\n]+)/i)?.[1] || '';
    const questions = questionLine.split('|').map(normalizeForCache);
    const isNew = questions.every((question) => !existingQuestions.has(question));
    if (isNew) questions.forEach((question) => existingQuestions.add(question));
    return isNew;
  });
  return [current, ...additions].filter(Boolean).join('\n\n');
}

async function findSavedQAMatch(question) {
  if (!savedQAEntries.length) return null;
  const parts = splitQuestionParts(question);
  const partMatches = parts.map((part, partIndex) => {
    const candidate = rankSavedQACandidates(part, 1)[0];
    return candidate ? { ...candidate, partIndex } : null;
  });
  const directPartMatches = [];
  const matchedPartIndexes = new Set();
  for (const candidate of partMatches) {
    if (!candidate || candidate.score < 0.8) continue;
    if (!directPartMatches.some((match) => match.entry === candidate.entry)) {
      directPartMatches.push(candidate);
    }
    matchedPartIndexes.add(candidate.partIndex);
  }
  if (directPartMatches.length > 1) {
    return {
      entry: directPartMatches[0].entry,
      entries: directPartMatches.map((match) => match.entry),
      score: Math.max(...directPartMatches.map((match) => match.score)),
      remainingQuestion: parts
        .filter((_, index) => !matchedPartIndexes.has(index))
        .join(' and ')
        .trim(),
      relatedEntries: selectDiverseSavedCandidates(
        rankSavedQACandidates(question, 8),
        3,
      ).map((candidate) => candidate.entry),
    };
  }
  let best = null;
  let bestWhole = null;
  for (const entry of savedQAEntries) {
    const variants = getSavedQuestionVariants(entry);
    for (const variant of variants) {
      for (let index = 0; index < parts.length; index += 1) {
        const score = scoreSavedQuestion(parts[index], variant);
        if (!best || score > best.score) {
          best = { entry, score, partIndex: index, parts, variant };
        }
      }
      if (parts.length > 1) {
        const wholeScore = scoreSavedQuestion(question, variant) - 0.08;
        if (!bestWhole || wholeScore > bestWhole.score) {
          bestWhole = { entry, score: wholeScore, partIndex: -1, parts, variant };
        }
        if (!best || wholeScore > best.score) {
          best = { entry, score: wholeScore, partIndex: -1, parts, variant };
        }
      }
    }
  }
  if (
    bestWhole
    && bestWhole.entry === best?.entry
    && bestWhole.score >= best.score - 0.05
  ) {
    best = bestWhole;
  }
  if (!best || best.score < 0.8) {
    best = await findSemanticSavedQAMatch(question, parts);
  }
  if (!best || best.score < 0.76) return null;
  const remainingParts = best.partIndex >= 0
    ? best.parts.filter((_, index) => index !== best.partIndex)
    : [];
  return {
    entry: best.entry,
    entries: [best.entry],
    score: best.score,
    remainingQuestion: remainingParts.join(' and ').trim(),
    relatedEntries: selectDiverseSavedCandidates(
      rankSavedQACandidates(question, 8),
      3,
    ).map((candidate) => candidate.entry),
  };
}

function rankSavedQACandidates(question, limit = 8) {
  const candidates = savedQAEntries.map((entry) => {
    const score = Math.max(
      ...getSavedQuestionVariants(entry)
        .map((variant) => scoreSavedQuestion(question, variant)),
    );
    return { entry, score, topic: inferSavedEntryTopic(entry) };
  });
  return candidates
    .filter((candidate) => candidate.score >= 0.18)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);
}

function selectDiverseSavedCandidates(candidates, limit) {
  const selected = [];
  const topics = new Set();
  for (const candidate of candidates) {
    if (topics.has(candidate.topic)) continue;
    selected.push(candidate);
    topics.add(candidate.topic);
    if (selected.length >= limit) break;
  }
  return selected;
}

function inferSavedEntryTopic(entry) {
  const text = normalizeForCache(
    `${entry.question} ${(entry.aliases || []).join(' ')} ${entry.answer}`,
  );
  const topics = [
    ['ai-interview', /\bai interview\b|\bmock interview\b/],
    ['lingualeap', /\blingualeap\b|\blanguage learning\b/],
    ['e-shark-tank', /\bshark tank\b|\bstartup pitch\b/],
    ['vehicle-detector', /\bhelmet\b|\bnumber plate\b|\bopencv\b/],
    ['internship', /\binternship\b|\borbit avanya\b/],
  ];
  return topics.find(([, pattern]) => pattern.test(text))?.[0]
    || tokenizeForMatch(entry.question).slice(0, 4).join('-')
    || normalizeForCache(entry.question);
}

function getRelatedSavedMemory(question, limit = 3) {
  const candidates = selectDiverseSavedCandidates(
    rankSavedQACandidates(question, 10),
    limit,
  ).filter((candidate) => candidate.score >= 0.24);
  if (!candidates.length) return '';
  return `[RELATED SAVED ANSWERS]\n${candidates.map((candidate, index) => {
    return `${index + 1}. ${candidate.entry.question}\n${candidate.entry.answer.slice(0, 650)}`;
  }).join('\n\n')}`;
}

function getSavedQuestionVariants(entry) {
  const variants = [entry.question, ...(entry.aliases || [])];
  for (const intent of BUILTIN_QUESTION_INTENTS) {
    if (intent.some((phrase) => scoreSavedQuestion(entry.question, phrase) >= 0.82)) {
      variants.push(...intent);
    }
  }
  return [...new Set(variants.map((variant) => variant.trim()).filter(Boolean))];
}

async function warmSavedQASemanticIndex() {
  const version = hashString(JSON.stringify(savedQAEntries));
  if (!savedQAEntries.length) {
    savedQAEmbeddingIndex = [];
    savedQAEmbeddingVersion = version;
    return;
  }
  if (savedQAEmbeddingVersion === version && savedQAEmbeddingIndex.length) return;
  if (semanticIndexPromise) return semanticIndexPromise;

  semanticIndexPromise = (async () => {
    const records = [];
    for (let entryIndex = 0; entryIndex < savedQAEntries.length; entryIndex += 1) {
      const entry = savedQAEntries[entryIndex];
      for (const variant of getSavedQuestionVariants(entry)) {
        records.push({ entryIndex, variant });
      }
    }
    const result = await window.electronAPI.embedTexts({
      texts: records.map((record) => record.variant),
    });
    savedQAEmbeddingIndex = records.map((record, index) => ({
      ...record,
      embedding: result.embeddings[index],
    })).filter((record) => Array.isArray(record.embedding));
    savedQAEmbeddingVersion = version;
  })().catch(() => {
    savedQAEmbeddingIndex = [];
  }).finally(() => {
    semanticIndexPromise = null;
  });
  return semanticIndexPromise;
}

async function findSemanticSavedQAMatch(question, parts) {
  await warmSavedQASemanticIndex();
  if (!savedQAEmbeddingIndex.length) return null;
  try {
    const queryTexts = [...parts, question];
    const result = await window.electronAPI.embedTexts({ texts: queryTexts });
    const bestByEntry = new Map();
    const wholeByEntry = new Map();
    for (let queryIndex = 0; queryIndex < result.embeddings.length; queryIndex += 1) {
      const queryEmbedding = result.embeddings[queryIndex];
      for (const record of savedQAEmbeddingIndex) {
        const score = cosineSimilarity(queryEmbedding, record.embedding);
        const existing = bestByEntry.get(record.entryIndex);
        if (!existing || score > existing.score) {
          const candidate = {
            entry: savedQAEntries[record.entryIndex],
            score,
            partIndex: queryIndex < parts.length ? queryIndex : -1,
            parts,
            variant: record.variant,
          };
          bestByEntry.set(record.entryIndex, candidate);
        }
        if (queryIndex === result.embeddings.length - 1) {
          const existingWhole = wholeByEntry.get(record.entryIndex);
          if (!existingWhole || score > existingWhole.score) {
            wholeByEntry.set(record.entryIndex, {
              entry: savedQAEntries[record.entryIndex],
              score,
              partIndex: -1,
              parts,
              variant: record.variant,
            });
          }
        }
      }
    }
    const ranked = [...bestByEntry.values()].sort((left, right) => right.score - left.score);
    const best = ranked[0];
    const secondBestScore = ranked[1]?.score ?? 0;
    if (!best) return null;
    const bestEntryIndex = savedQAEntries.indexOf(best.entry);
    const wholeCandidate = wholeByEntry.get(bestEntryIndex);
    if (wholeCandidate && wholeCandidate.score >= best.score - 0.08) {
      best.partIndex = -1;
      best.score = Math.max(best.score, wholeCandidate.score);
      best.variant = wholeCandidate.variant;
    }
    const margin = best.score - secondBestScore;
    if (best.score < 0.38 || margin < 0.055) return null;
    return {
      ...best,
      score: 0.8 + Math.min(0.15, margin),
      semanticScore: best.score,
    };
  } catch {
    return null;
  }
}

function cosineSimilarity(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) {
    return 0;
  }
  let dot = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;
  for (let index = 0; index < left.length; index += 1) {
    dot += left[index] * right[index];
    leftMagnitude += left[index] * left[index];
    rightMagnitude += right[index] * right[index];
  }
  const denominator = Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude);
  return denominator ? dot / denominator : 0;
}

function splitQuestionParts(question) {
  const parts = String(question || '')
    .split(/\s*(?:\?|;|,\s+|\.\s+|\band\b|\balso\b|\bplus\b)\s*/i)
    .map((part) => part.trim())
    .filter((part) => part.split(/\s+/).length >= 2);
  return parts.length ? parts : [String(question || '').trim()];
}

function scoreSavedQuestion(spokenQuestion, savedQuestion) {
  const spoken = normalizeForCache(spokenQuestion);
  const saved = normalizeForCache(savedQuestion);
  if (!spoken || !saved) return 0;
  if (spoken === saved) return 1;

  const spokenWords = spoken.split(' ');
  const savedWords = saved.split(' ');
  const spokenTerms = tokenizeForMatch(spoken);
  const savedTerms = tokenizeForMatch(saved);
  const sharedTerms = savedTerms.filter((term) => spokenTerms.includes(term));
  const coverage = savedTerms.length ? sharedTerms.length / savedTerms.length : 0;
  const similarity = textSimilarity(spoken, saved);

  if (spoken.includes(saved) || saved.includes(spoken)) {
    const lengthRatio = Math.min(spokenWords.length, savedWords.length)
      / Math.max(spokenWords.length, savedWords.length);
    return 0.82 + lengthRatio * 0.16;
  }
  if (savedTerms.length === 1 && coverage === 1) {
    const definitionIntent = /\b(what is|define|explain|tell me about)\b/i;
    const comparisonIntent = /\b(difference|between|compare|versus|vs)\b/i;
    return !comparisonIntent.test(spokenQuestion)
      && definitionIntent.test(spokenQuestion)
      && definitionIntent.test(savedQuestion)
      ? 0.9
      : 0.72;
  }
  return coverage * 0.72 + similarity * 0.28;
}

function resetUtterance() {
  utteranceChunks = [];
  utteranceSampleCount = 0;
  speechActive = false;
  silenceStartedAt = 0;
  lastPartialAt = 0;
  partialInFlight = false;
}

function concatenateAudio(chunks) {
  const length = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const output = new Float32Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }
  return output;
}

function resampleAudio(input, sourceRate, targetRate) {
  if (sourceRate === targetRate) return input;
  const ratio = sourceRate / targetRate;
  const output = new Float32Array(Math.floor(input.length / ratio));
  for (let i = 0; i < output.length; i += 1) {
    const sourceIndex = i * ratio;
    const left = Math.floor(sourceIndex);
    const right = Math.min(left + 1, input.length - 1);
    const weight = sourceIndex - left;
    output[i] = input[left] * (1 - weight) + input[right] * weight;
  }
  return output;
}

function addTLine(text, tag) {
  interimEl?.remove();
  interimEl = null;
  clearEmpty('transcript-area');
  el('transcript-area').appendChild(makeTLine(escapeHtml(text), tag));
  scrollBot('transcript-area');
}

function makeTLine(html, tag, extraClass = '') {
  const labels = { iv: 'THEM', me: 'YOU', sys: 'SYS' };
  const div = document.createElement('div');
  div.className = 't-line';
  div.innerHTML = `<span class="t-tag ${tag}">${labels[tag] || tag}</span>
    <span class="t-text ${extraClass}">${html}</span>`;
  return div;
}

function addSysLine(text) {
  clearEmpty('transcript-area');
  el('transcript-area').appendChild(
    makeTLine(`<i>${escapeHtml(text)}</i>`, 'sys'),
  );
  scrollBot('transcript-area');
}

function sendQ() {
  const input = el('q-input');
  const question = normalizeSpeechText(input.value.trim());
  if (!question) return;
  input.value = '';
  committedTranscript = '';
  addTLine(question, 'iv');
  conversationCtx.push({ role: 'user', content: question });
  streamAnswer(question);
}

async function streamAnswer(question, screenshotB64 = null) {
  question = normalizeSpeechText(question);
  const projectPlan = screenshotB64
    ? null
    : window.ProjectPortfolio.planProjectQuestion(question, projectPortfolio);
  if (projectPlan) {
    showProjectPortfolioAnswer(question, projectPlan);
    return;
  }
  const savedMatch = screenshotB64 ? null : await findSavedQAMatch(question);
  if (savedMatch && !savedMatch.remainingQuestion) {
    showSavedAnswer(question, savedMatch);
    return;
  }
  if (!aiReady) {
    const aiStatus = await window.electronAPI.checkAI();
    aiReady = Boolean(aiStatus.ok && aiStatus.installedText);
  }
  if (!aiReady) {
    addAnswerBlock(
      question,
      'The selected text AI is not ready. Open Settings and check the provider status.',
      true,
    );
    openContext();
    return;
  }
  if (savedMatch?.remainingQuestion) {
    await streamSavedCompletion(question, savedMatch);
    return;
  }
  cancelActiveAnswer();
  const questionProfile = analyzeQuestion(question);
  const retrievalLimit = questionProfile.type === 'technical' || questionProfile.type === 'project' ? 2 : 1;
  const resumeMemory = getRelevantDocumentMemory(
    `RESUME: ${resumeName || 'uploaded resume'}`,
    resumeText,
    resumeChunkCache,
    question,
    retrievalLimit,
    questionProfile.type === 'project' ? 1500 : 1100,
  );
  const notesMemory = getRelevantDocumentMemory(
    'RELEVANT INTERVIEW NOTES',
    interviewNotesText,
    notesChunkCache,
    question,
    retrievalLimit,
    questionProfile.type === 'project' ? 2100 : 1600,
  );
  const relatedSavedMemory = screenshotB64 ? '' : getRelatedSavedMemory(question, 3);
  const contextParts = [
    `[CANDIDATE SPEAKING STYLE]\n${ATHARVA_SPEAKING_STYLE}`,
    userContext && `[PRACTICE CONTEXT]\n${userContext.slice(0, 700)}`,
    aboutMe && `[ABOUT THE CANDIDATE]\n${aboutMe.slice(0, 900)}`,
    jobInfo && `[TARGET JOB]\n${jobInfo.slice(0, 900)}`,
    resumeMemory,
    notesMemory,
    relatedSavedMemory,
    getQuestionTypeRule(questionProfile),
    getQuestionSpecificRule(question, Boolean(resumeMemory || notesMemory)),
  ].filter(Boolean);
  const system = contextParts.length
    ? `${SYSTEM_PROMPT}\n\n${contextParts.join('\n\n')}`
    : SYSTEM_PROMPT;
  const messages = buildMessages(question, screenshotB64);
  const cacheKey = screenshotB64
    ? ''
    : makeAnswerCacheKey(question, [
      userContext,
      aboutMe,
      jobInfo,
      resumeMemory,
      notesMemory,
      relatedSavedMemory,
      questionProfile.type,
    ].join('\n'));
  const cached = cacheKey && findCachedAnswer(question, cacheKey);

  setStatus(cached ? 'CACHED' : 'ROUTING', 'thinking');
  setBadge('ai-badge', cached ? 'CACHED' : 'THINKING', cached ? 'idle' : 'rec');
  const { block, textEl } = createAnswerBlock(question, questionProfile);
  const requestId = `${Date.now()}-${answerIdx}`;
  activeAnswerRequestId = requestId;
  pendingAnswers.set(requestId, {
    block,
    textEl,
    fullText: '',
    allowPersonalExample: Boolean(resumeMemory || notesMemory || aboutMe),
    question,
    questionProfile,
    system,
    messages,
    hasImage: Boolean(screenshotB64),
    cacheKey,
    repairAttempted: false,
    repairInProgress: false,
    repairText: '',
  });

  if (cached) {
    const pending = pendingAnswers.get(requestId);
    pending.fullText = cached;
    pending.textEl.textContent = cached;
    finishAnswer(requestId);
    toast('FAST CACHE HIT');
    return;
  }

  try {
    await window.electronAPI.requestAI({
      requestId,
      system,
      messages,
      hasImage: Boolean(screenshotB64),
    });
  } catch (error) {
    const pending = pendingAnswers.get(requestId);
    if (pending) {
      pending.textEl.textContent = `Error: ${error.message}`;
      finishAnswer(requestId, true);
    }
  }
}

function showSavedAnswer(question, match) {
  cancelActiveAnswer();
  const profile = analyzeQuestion(question);
  const { block, textEl } = createAnswerBlock(question, profile);
  const answer = getCombinedSavedAnswer(match);
  textEl.textContent = answer;
  block.classList.remove('streaming');
  addCopyButton(block, answer);
  conversationCtx.push({ role: 'assistant', content: answer });
  if (conversationCtx.length > 20) conversationCtx = conversationCtx.slice(-20);
  setStatus('SAVED ANSWER', '');
  setBadge('ai-badge', 'SAVED', 'ok');
  toast('SAVED Q&A MATCH');
}

function showProjectPortfolioAnswer(question, plan) {
  cancelActiveAnswer();
  const profile = analyzeQuestion(question);
  const { block, textEl } = createAnswerBlock(question, profile);
  const answer = window.ProjectPortfolio.buildProjectAnswer(plan);
  textEl.textContent = answer;
  block.classList.remove('streaming');
  addCopyButton(block, answer);
  conversationCtx.push({ role: 'assistant', content: answer });
  if (conversationCtx.length > 20) conversationCtx = conversationCtx.slice(-20);
  setStatus('PROJECT MEMORY', '');
  setBadge('ai-badge', 'PORTFOLIO', 'ok');
  toast(`PROJECT MEMORY: ${plan.projects.length} MATCHED`);
}

function getCombinedSavedAnswer(match) {
  const entries = match.entries?.length ? match.entries : [match.entry];
  return entries
    .filter(Boolean)
    .map((entry) => entry.answer.trim())
    .filter(Boolean)
    .join('\n\n');
}

async function streamSavedCompletion(question, match) {
  cancelActiveAnswer();
  const profile = analyzeQuestion(question);
  const { block, textEl } = createAnswerBlock(question, profile);
  const requestId = `${Date.now()}-${answerIdx}`;
  activeAnswerRequestId = requestId;
  const combinedSavedAnswer = getCombinedSavedAnswer(match);
  textEl.textContent = buildSavedCombinedAnswer(combinedSavedAnswer, '');
  const system = `Write only a natural spoken addition to a saved interview answer.

${ATHARVA_SPEAKING_STYLE}

[SAVED ANSWER COMPLETION]
The exact saved answer below must remain unchanged:
${combinedSavedAnswer}

Answer only this unmatched part of the question:
${match.remainingQuestion}

Return 45 to 80 words only. Do not repeat or rewrite the saved answer. Do not add
Full Answer or Short Version headings. Use the same simple conversational style
and only supported facts.`;
  const messages = [{
    role: 'user',
    content: `Complete only the missing part: ${match.remainingQuestion}`,
  }];
  pendingAnswers.set(requestId, {
    block,
    textEl,
    fullText: '',
    allowPersonalExample: true,
    question,
    system,
    messages,
    hasImage: false,
    cacheKey: '',
    repairAttempted: true,
    repairInProgress: false,
    repairText: '',
    savedCompletion: true,
    savedAnswer: combinedSavedAnswer,
  });
  setStatus('ROUTING', 'thinking');
  setBadge('ai-badge', 'SAVED + AI', 'rec');
  try {
    await window.electronAPI.requestAI({
      requestId,
      system,
      messages,
      hasImage: false,
    });
  } catch (error) {
    const pending = pendingAnswers.get(requestId);
    if (!pending) return;
    pending.fullText = '';
    pending.textEl.textContent = pending.savedAnswer;
    toast(`Extra answer failed; keeping saved answer: ${error.message}`);
    finishAnswer(requestId);
  }
}

function buildSavedCombinedAnswer(savedAnswer, generatedAnswer) {
  const saved = String(savedAnswer || '').trim();
  const generated = cleanAnswerOpening(String(generatedAnswer || '').trim());
  return generated
    ? `${saved}\n\nAdditional Answer:\n${generated}`
    : `${saved}\n\nAdditional Answer:\nGenerating the unmatched part...`;
}

function cancelActiveAnswer() {
  if (!activeAnswerRequestId) return;
  window.electronAPI.cancelAI(activeAnswerRequestId).catch(() => {});
  pendingAnswers.delete(activeAnswerRequestId);
  activeAnswerRequestId = '';
}

function analyzeQuestion(question) {
  const text = question.toLowerCase();
  const scores = {
    project: scoreKeywords(text, [
      'project', 'ai interview', 'lingualeap', 'e-shark', 'helmet', 'detector',
      'number plate', 'built', 'made', 'explain your',
    ]),
    technical: scoreKeywords(text, [
      'react', 'javascript', 'node', 'sql', 'nosql', 'python', 'api', 'useeffect',
      'closure', 'async', 'await', 'dom', 'database', 'join', 'state', 'props',
      'fastapi', 'flask', 'oop',
    ]),
    behavioral: scoreKeywords(text, [
      'time you', 'conflict', 'challenge', 'team', 'handled', 'mistake',
      'pressure', 'difficult', 'leadership', 'deadline',
    ]),
    hr: scoreKeywords(text, [
      'tell me about yourself', 'why should', 'why hire', 'where do you see',
      'strength', 'weakness', 'salary', 'relocate', 'motivate', 'work environment',
    ]),
    trap: scoreKeywords(text, [
      'actually good', 'over someone', 'train your own', 'exactly was your',
      'gap', 'low cgpa', 'why cgpa', 'are you sure', 'why not',
    ]),
  };
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const type = ranked[0][1] > 0 ? ranked[0][0] : 'general';
  const confidence = ranked[0][1] >= 4
    ? 'HIGH CONFIDENCE'
    : ranked[0][1] >= 2
    ? 'MEDIUM CONFIDENCE'
    : 'NEEDS CONTEXT';
  return { type, confidence };
}

function scoreKeywords(text, keywords) {
  return keywords.reduce((score, keyword) => {
    return text.includes(keyword) ? score + (keyword.includes(' ') ? 2 : 1) : score;
  }, 0);
}

function getQuestionTypeRule(profile) {
  const rules = {
    technical: 'For technical questions, explain the concept simply, then connect it to one practical use or example if supported.',
    behavioral: 'For behavioral questions, give a real situation, what action was taken, and what was learned. Do not name STAR sections.',
    project: 'For project questions, cover idea, stack, your contribution, one challenge, and one improvement or takeaway.',
    hr: 'For HR questions, be honest, confident, and practical. Avoid sounding memorized.',
    trap: 'For trap questions, answer honestly without becoming defensive. Admit limits clearly and show how Atharva is improving.',
    general: 'Answer directly with simple words and only relevant details.',
  };
  return `[QUESTION TYPE: ${profile.type.toUpperCase()} / ${profile.confidence}]
${rules[profile.type] || rules.general}`;
}

function getQuestionSpecificRule(question, hasPersonalFacts) {
  const normalized = question.toLowerCase();
  if (/\b(weakness|weak area|improve about yourself)\b/.test(normalized)) {
    return `[ANSWER RULE]
Use only the saved weakness facts. Do not mention an internship, project, query,
database, or made-up example. State the weakness, current level, and how it is
being improved.`;
  }
  if (/\b(strength|strongest skill)\b/.test(normalized)) {
    return `[ANSWER RULE]
Name the strength directly and support it only with experience found in the
relevant facts. Do not add a weakness unless asked.`;
  }
  if (/\b(internship|orbit avanya)\b/.test(normalized)) {
    return `[ANSWER RULE]
Describe the exact frontend work and teamwork from the saved facts. Keep the
same ownership level and do not claim backend work.`;
  }
  return hasPersonalFacts
    ? `[ANSWER RULE]
Use a first-person example only if that exact experience appears in the relevant
facts above. Never change the company, project, technology, or work done.`
    : `[ANSWER RULE]
No personal experience was supplied for this topic. Explain the concept directly.
Do not invent an internship, company, project, task, or first-person example.`;
}

function getRelevantDocumentMemory(label, documentText, cache, question, limit, maxLength) {
  if (!documentText) return '';
  const queryTerms = tokenizeForMatch(question);
  if (cache.text !== documentText) {
    cache.text = documentText;
    cache.chunks = chunkDocumentText(documentText);
  }
  const chunks = cache.chunks;
  const ranked = chunks
    .map((chunk, index) => ({
      chunk,
      index,
      score: scoreNotesChunk(chunk, queryTerms),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index);
  const selected = ranked
    .filter((item) => item.score > 0)
    .slice(0, limit);
  const useful = selected.length ? selected : ranked.slice(0, 1);
  const text = useful.map((item) => item.chunk).join('\n\n').slice(0, maxLength);
  return text ? `[${label}]\n${text}` : '';
}

function chunkDocumentText(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const chunks = [];
  let current = [];
  let length = 0;
  for (const line of lines) {
    const startsSection = /^(?:PART\s+\d+|Q:|.*TRAP:?\s*Q:|\d+\.\d+\s)/i.test(line);
    if (current.length && (startsSection || length + line.length > 1800)) {
      chunks.push(current.join('\n'));
      current = [];
      length = 0;
    }
    current.push(line);
    length += line.length + 1;
  }
  if (current.length) chunks.push(current.join('\n'));
  return chunks;
}

function tokenizeForMatch(text) {
  const stopWords = new Set([
    'about', 'and', 'are', 'can', 'could', 'did', 'does', 'explain', 'for',
    'from', 'have', 'how', 'into', 'that', 'the', 'this', 'through', 'tell',
    'what', 'when', 'where', 'which', 'why', 'with', 'would', 'your', 'you',
  ]);
  return [...new Set(
    text.toLowerCase()
      .replace(/[^\p{L}\p{N}+#.]+/gu, ' ')
      .split(/\s+/)
      .filter((term) => term.length > 2 && !stopWords.has(term)),
  )];
}

function scoreNotesChunk(chunk, queryTerms) {
  const normalized = chunk.toLowerCase();
  const heading = normalized.split('\n', 1)[0];
  return queryTerms.reduce((score, term) => {
    const occurrences = normalized.split(term).length - 1;
    const headingBonus = heading.includes(term) ? 8 : 0;
    return score
      + Math.min(occurrences, 4) * (term.length >= 7 ? 3 : 2)
      + headingBonus;
  }, 0);
}

async function finishAnswer(requestId, isError = false) {
  const pending = pendingAnswers.get(requestId);
  if (!pending) return;
  pending.block.classList.remove('streaming');

  if (!isError && pending.savedCompletion) {
    const finalAnswer = pending.fullText.trim()
      ? buildSavedCombinedAnswer(pending.savedAnswer, pending.fullText)
      : pending.savedAnswer;
    pending.fullText = finalAnswer;
    pending.textEl.textContent = finalAnswer;
    addCopyButton(pending.block, finalAnswer);
    conversationCtx.push({ role: 'assistant', content: finalAnswer });
    if (conversationCtx.length > 20) conversationCtx = conversationCtx.slice(-20);
    pendingAnswers.delete(requestId);
    if (activeAnswerRequestId === requestId) activeAnswerRequestId = '';
    setStatus('READY', '');
    setBadge('ai-badge', 'STANDBY', 'idle');
    return;
  }

  if (!isError) {
    if (pending.repairInProgress) {
      pending.repairInProgress = false;
      pending.fullText = pending.repairText || pending.fullText;
      pending.repairText = '';
    }
    pending.fullText = sanitizeAnswer(
      pending.fullText,
      pending.allowPersonalExample,
    );
    pending.textEl.textContent = pending.fullText;
    if (!isAnswerGoodEnough(pending.fullText, pending.question, pending.system) && !pending.repairAttempted) {
      await repairAnswerInSameBlock(requestId, pending);
      return;
    }
    addCopyButton(pending.block, pending.fullText);
    conversationCtx.push({ role: 'assistant', content: pending.fullText });
    if (conversationCtx.length > 20) conversationCtx = conversationCtx.slice(-20);
    if (pending.cacheKey) {
      rememberAnswer(
        pending.cacheKey,
        pending.fullText,
        pending.question,
        pending.system,
      );
    }
  }

  pendingAnswers.delete(requestId);
  if (activeAnswerRequestId === requestId) activeAnswerRequestId = '';
  setStatus(isError ? 'ERROR' : 'READY', '');
  setBadge('ai-badge', isError ? 'ERROR' : 'STANDBY', 'idle');
}

function addCopyButton(block, text) {
  block.querySelector('.copy-btn')?.remove();
  const copyButton = document.createElement('button');
  copyButton.className = 'copy-btn';
  copyButton.textContent = 'COPY';
  copyButton.onclick = () => {
    navigator.clipboard.writeText(text);
    toast('COPIED');
  };
  block.appendChild(copyButton);
}

function isAnswerGoodEnough(text, question = '', sourceContext = '') {
  const cleaned = String(text || '').trim();
  if (!/^Full Answer:/im.test(cleaned) || !/^Short Version:/im.test(cleaned)) return false;
  const fullMatch = cleaned.match(/Full Answer:\s*([\s\S]*?)(?:\n\s*Short Version:|$)/i);
  const shortMatch = cleaned.match(/Short Version:\s*([\s\S]*)/i);
  const fullWords = countWords(fullMatch?.[1] || '');
  const shortWords = countWords(shortMatch?.[1] || '');
  if (fullWords < 90 || shortWords < 18) return false;
  if (/error:|rate limit|api key|fetch failed|unavailable/i.test(cleaned)) return false;
  const sentences = (fullMatch?.[1] || '')
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => normalizeForCache(sentence))
    .filter((sentence) => sentence.length > 15);
  if (new Set(sentences).size < Math.ceil(sentences.length * 0.75)) return false;
  const questionTerms = tokenizeForMatch(question);
  const answerText = normalizeForCache(fullMatch?.[1] || '');
  if (questionTerms.length && !questionTerms.some((term) => answerText.includes(term))) {
    return false;
  }
  const numericClaims = cleaned.match(/\b\d+(?:\.\d+)?%?\b/g) || [];
  if (
    numericClaims.some((claim) => !sourceContext.includes(claim))
    && /\b(increased|improved|reduced|users|customers|accuracy|revenue|saved|faster)\b/i.test(cleaned)
  ) {
    return false;
  }
  return true;
}

function countWords(text) {
  return (String(text || '').match(/\b[\p{L}\p{N}+#.]+\b/gu) || []).length;
}

async function repairAnswerInSameBlock(requestId, pending) {
  pending.repairAttempted = true;
  pending.repairInProgress = true;
  pending.repairText = '';
  const originalAnswer = pending.fullText;
  setStatus('REFINING', 'thinking');
  setBadge('ai-badge', 'REFINING', 'rec');
  const repairSystem = `${pending.system}

[STRICT REPAIR RULE]
Your previous answer was too short or missing the required format. Rewrite it now.
Must include exactly:
Full Answer:
100 to 140 words.

Short Version:
25 to 40 words.
Keep it simple, natural, conversational, and fact-safe.`;
  try {
    await window.electronAPI.requestAI({
      requestId,
      system: repairSystem,
      messages: [
        ...pending.messages,
        {
          role: 'user',
          content: `Rewrite the answer for this question properly: ${pending.question}`,
        },
      ],
      hasImage: pending.hasImage,
      preferReliableFallback: true,
    });
  } catch (error) {
    pending.repairInProgress = false;
    pending.repairText = '';
    pending.fullText = originalAnswer;
    pending.textEl.textContent = originalAnswer;
    toast(`Repair failed, keeping first answer: ${error.message}`);
    finishAnswer(requestId);
  }
}

function makeAnswerCacheKey(question, context) {
  return `${normalizeForCache(question)}::${hashString(context).slice(0, 12)}`;
}

function normalizeForCache(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+#.]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hashString(text) {
  let hash = 2166136261;
  const input = String(text || '');
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

function rememberAnswer(key, answer, question = '', sourceContext = '') {
  if (!key || !isAnswerGoodEnough(answer, question, sourceContext)) return;
  if (answerCache.has(key)) answerCache.delete(key);
  answerCache.set(key, answer);
  while (answerCache.size > ANSWER_CACHE_LIMIT) {
    answerCache.delete(answerCache.keys().next().value);
  }
}

function findCachedAnswer(question, exactKey) {
  if (answerCache.has(exactKey)) return answerCache.get(exactKey);
  const contextHash = exactKey.split('::').pop();
  const normalizedQuestion = normalizeForCache(question);
  for (const [key, answer] of answerCache) {
    if (!key.endsWith(`::${contextHash}`)) continue;
    const cachedQuestion = key.slice(0, -(contextHash.length + 2));
    if (textSimilarity(normalizedQuestion, cachedQuestion) >= 0.86) return answer;
  }
  return '';
}

function cleanAnswerOpening(text) {
  return text.replace(
    /^\s*(?:(?:okay|ok|yeah|great(?:\s+question)?|sure|certainly|absolutely|well|thanks(?:\s+for\s+asking)?|so|hey(?:\s+there)?)[!,.:;\s-]*)+/i,
    '',
  );
}

function sanitizeAnswer(text, allowPersonalExample) {
  const cleaned = cleanAnswerOpening(text);
  if (allowPersonalExample) return cleaned;
  return cleaned
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => {
      return !/\b(?:I|I'm|I've|I'd|my|me|we|we're|we've|our)\b/i.test(sentence);
    })
    .join(' ')
    .trim();
}

function buildMessages(question, screenshotB64) {
  if (screenshotB64) {
    return [{
      role: 'user',
      content: question,
      images: [screenshotB64],
    }];
  }

  const isShortFollowUp = question.trim().split(/\s+/).length <= 7
    && /^(why|how|what about|explain|tell me more|can you elaborate|and)\b/i.test(question.trim());
  const context = conversationCtx.slice(isShortFollowUp ? -4 : -2);
  if (!context.length || context[context.length - 1]?.content !== question) {
    context.push({ role: 'user', content: question });
  }
  return context;
}

function createAnswerBlock(question, questionProfile) {
  const id = `answer-${++answerIdx}`;
  const time = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const block = document.createElement('div');
  block.className = 'ans-block streaming';
  block.innerHTML = `
    <div class="ans-meta">
      <span class="ans-icon">*</span>
      <span class="ans-lbl">COACH ANSWER</span>
      <span class="ans-time">${time}</span>
    </div>
    <div class="ans-tags">
      <span class="ans-chip strong">${questionProfile.type.toUpperCase()}</span>
      <span class="ans-chip">${questionProfile.confidence}</span>
    </div>
    <div class="ans-q">${escapeHtml(question.slice(0, 100))}${question.length > 100 ? '...' : ''}</div>
    <div class="ans-text" id="${id}" style="font-size:${fontSize}px">...</div>`;
  el('answer-area').replaceChildren(block);
  return { block, textEl: el(id) };
}

function addAnswerBlock(question, text, isError = false) {
  const profile = analyzeQuestion(question);
  const { block, textEl } = createAnswerBlock(question, profile, []);
  textEl.textContent = text;
  block.classList.remove('streaming');
  if (isError) textEl.style.color = 'var(--danger)';
}

async function captureScreen() {
  toast('CAPTURING PRACTICE MATERIAL...');
  const dataUrl = await window.electronAPI.captureScreen();
  if (!dataUrl) {
    toast('Capture failed');
    return;
  }
  capturedB64 = dataUrl.split(',')[1];
  el('scr-img').src = dataUrl;
  el('scr-img').style.display = 'block';
  el('scr-ph').style.display = 'none';
  el('sc-dot').className = 'status-dot live';
  toast('SCREEN CAPTURED');
}

async function analyzeScreen() {
  if (!capturedB64) {
    await captureScreen();
    if (!capturedB64) return;
  }

  el('scan-btn').disabled = true;
  el('scan-btn').textContent = 'ANALYZING...';
  addSysLine('Reviewing captured practice material...');
  await streamAnswer(
    'Read the visible practice question and answer only that question directly.',
    capturedB64,
  );
  el('scan-btn').disabled = false;
  el('scan-btn').textContent = 'REVIEW PRACTICE SCREEN';
}

function setFontSize(value) {
  fontSize = Number(value);
  document.querySelectorAll('.ans-text, .t-text').forEach((node) => {
    node.style.fontSize = `${fontSize}px`;
  });
  el('fs-val').textContent = `${fontSize}px`;
}

function clearAll() {
  resetArea(
    'transcript-area',
    'O',
    'PRESS AUDIO OR TYPE A QUESTION<br>CTRL+SHIFT+M: AUDIO ON/OFF<br>CTRL+SHIFT+ENTER: SEND CURRENT SPEECH',
  );
  resetArea(
    'answer-area',
    '*',
    'COACHING ANSWERS APPEAR HERE<br>USE FOR PRACTICE AND REVIEW',
  );
  conversationCtx = [];
  committedTranscript = '';
  pendingSpokenTurns = [];
  latestPartialTranscript = '';
  manualQuestion = '';
  manualQuestionAt = 0;
  cancelActiveAnswer();
  answerCache.clear();
  clearTimeout(pendingSpokenAnswerTimer);
  pendingSpokenAnswerTimer = null;
  el('q-input').value = '';
  answerIdx = 0;
  toast('CLEARED');
}

function resetArea(id, icon, text) {
  el(id).innerHTML =
    `<div class="empty"><div class="empty-icon">${icon}</div>` +
    `<div class="empty-txt">${text}</div></div>`;
}

function openContext() {
  el('ctx-modal').classList.add('open');
  el('ollama-text-model-input').focus();
}

function closeContext() {
  el('ctx-modal').classList.remove('open');
}

async function saveContext() {
  userContext = el('ctx-input').value.trim();
  aboutMe = el('about-me-input').value.trim();
  jobInfo = el('job-info-input').value.trim();
  savedQAText = el('saved-qa-input').value.trim();
  savedQAEntries = parseSavedQA(savedQAText);
  if (savedQAText && !savedQAEntries.length) {
    updateSavedQAStatus();
    toast('SAVED Q&A FORMAT ERROR');
    return;
  }
  savedQAEmbeddingIndex = [];
  savedQAEmbeddingVersion = '';
  warmSavedQASemanticIndex();
  answerCache.clear();
  speechLanguage = el('language-input').value;
  ollamaUrl = el('ollama-url-input').value.trim().replace(/\/+$/, '');
  ollamaTextModel = el('ollama-text-model-input').value.trim();
  ollamaVisionModel = el('ollama-vision-model-input').value.trim();
  aiProvider = el('ai-provider-input').value;
  groqModel = el('groq-model-input').value.trim();
  const enteredGroqApiKey = el('groq-api-key-input').value.trim();
  const removeGroqApiKey = clearGroqApiKeyRequested;
  openRouterModels = el('openrouter-models-input').value.trim();
  const enteredOpenRouterApiKey = el('openrouter-api-key-input').value.trim();
  const removeOpenRouterApiKey = clearOpenRouterApiKeyRequested;
  const enteredGeminiApiKey = el('gemini-api-key-input').value.trim();
  const removeGeminiApiKey = clearGeminiApiKeyRequested;
  try {
    await window.electronAPI.saveSettings({
      context: userContext,
      language: speechLanguage,
      fontSize,
      ollamaUrl,
      ollamaTextModel,
      ollamaVisionModel,
      aiProvider,
      groqModel,
      groqApiKey: enteredGroqApiKey,
      clearGroqApiKey: removeGroqApiKey,
      openRouterModels,
      openRouterApiKey: enteredOpenRouterApiKey,
      clearOpenRouterApiKey: removeOpenRouterApiKey,
      geminiModel: el('gemini-model-input').value.trim(),
      geminiApiKey: enteredGeminiApiKey,
      clearGeminiApiKey: removeGeminiApiKey,
      resumeName,
      resumeText,
      aboutMe,
      jobInfo,
      interviewNotesName,
      interviewNotesText,
      projectPortfolioText,
      savedQAText,
    });
    hasGroqApiKey = removeGroqApiKey
      ? false
      : Boolean(enteredGroqApiKey || hasGroqApiKey);
    hasOpenRouterApiKey = removeOpenRouterApiKey
      ? false
      : Boolean(enteredOpenRouterApiKey || hasOpenRouterApiKey);
    hasGeminiApiKey = removeGeminiApiKey
      ? false
      : Boolean(enteredGeminiApiKey || hasGeminiApiKey);
    clearGroqApiKeyRequested = false;
    clearOpenRouterApiKeyRequested = false;
    clearGeminiApiKeyRequested = false;
    el('groq-api-key-input').value = '';
    el('openrouter-api-key-input').value = '';
    el('gemini-api-key-input').value = '';
    el('groq-api-key-input').placeholder = hasGroqApiKey
      ? 'Saved securely - leave blank to keep it'
      : 'gsk_...';
    el('gemini-api-key-input').placeholder = hasGeminiApiKey
      ? 'Saved securely - leave blank to keep it'
      : 'Google AI Studio key';
    el('openrouter-api-key-input').placeholder = hasOpenRouterApiKey
      ? 'Saved securely - leave blank to keep it'
      : 'sk-or-v1-...';
    el('clear-groq-key-btn').style.display = hasGroqApiKey ? 'block' : 'none';
    el('clear-openrouter-key-btn').style.display = hasOpenRouterApiKey ? 'block' : 'none';
    el('clear-gemini-key-btn').style.display = hasGeminiApiKey ? 'block' : 'none';
    await refreshAIStatus();
    updateSavedQAStatus();
    closeContext();
    toast('SETTINGS SAVED');
  } catch (error) {
    toast(error?.message || 'SETTINGS COULD NOT BE SAVED');
  }
}

async function loadSettings() {
  const settings = await window.electronAPI.getSettings();
  userContext = settings.context || '';
  speechLanguage = settings.language || 'en-US';
  fontSize = Number(settings.fontSize) || 12;
  ollamaUrl = settings.ollamaUrl || 'http://127.0.0.1:11434';
  ollamaTextModel = settings.ollamaTextModel || 'gemma3:4b';
  ollamaVisionModel = settings.ollamaVisionModel || 'gemma3:4b';
  aiProvider = settings.aiProvider || 'local';
  groqModel = settings.groqModel || 'llama-3.3-70b-versatile';
  hasGroqApiKey = Boolean(settings.hasGroqApiKey);
  clearGroqApiKeyRequested = false;
  openRouterModels = settings.openRouterModels || '';
  hasOpenRouterApiKey = Boolean(settings.hasOpenRouterApiKey);
  clearOpenRouterApiKeyRequested = false;
  geminiModel = settings.geminiModel || 'gemini-2.5-flash';
  hasGeminiApiKey = Boolean(settings.hasGeminiApiKey);
  clearGeminiApiKeyRequested = false;
  resumeName = settings.resumeName || '';
  resumeText = settings.resumeText || '';
  aboutMe = settings.aboutMe || '';
  jobInfo = settings.jobInfo || '';
  interviewNotesName = settings.interviewNotesName || '';
  interviewNotesText = settings.interviewNotesText || '';
  projectPortfolioText = settings.projectPortfolioText || '';
  projectPortfolio = parseProjectPortfolioText(projectPortfolioText);
  if (!projectPortfolio.length && interviewNotesText) {
    projectPortfolio = window.ProjectPortfolio.parseProjectPortfolio(interviewNotesText);
    projectPortfolioText = JSON.stringify(projectPortfolio);
  }
  savedQAText = settings.savedQAText || '';
  savedQAEntries = parseSavedQA(savedQAText);
  savedQAEmbeddingIndex = [];
  savedQAEmbeddingVersion = '';
  warmSavedQASemanticIndex();
  warmDocumentCaches();

  el('ollama-url-input').value = ollamaUrl;
  el('ollama-text-model-input').value = ollamaTextModel;
  el('ollama-vision-model-input').value = ollamaVisionModel;
  el('ai-provider-input').value = aiProvider;
  el('groq-model-input').value = groqModel;
  el('openrouter-models-input').value = openRouterModels;
  el('gemini-model-input').value = geminiModel;
  el('groq-api-key-input').placeholder = hasGroqApiKey
    ? 'Saved securely - leave blank to keep it'
    : 'gsk_...';
  el('gemini-api-key-input').placeholder = hasGeminiApiKey
    ? 'Saved securely - leave blank to keep it'
    : 'Google AI Studio key';
  el('openrouter-api-key-input').placeholder = hasOpenRouterApiKey
    ? 'Saved securely - leave blank to keep it'
    : 'sk-or-v1-...';
  el('clear-groq-key-btn').style.display = hasGroqApiKey ? 'block' : 'none';
  el('clear-openrouter-key-btn').style.display = hasOpenRouterApiKey ? 'block' : 'none';
  el('clear-gemini-key-btn').style.display = hasGeminiApiKey ? 'block' : 'none';
  updateProviderFields();
  el('ctx-input').value = userContext;
  el('about-me-input').value = aboutMe;
  el('job-info-input').value = jobInfo;
  el('saved-qa-input').value = savedQAText;
  updateResumeStatus();
  updateInterviewNotesStatus();
  updateSavedQAStatus();
  el('language-input').value = speechLanguage;
  el('fs-slider').value = fontSize;
  setFontSize(fontSize);
  await refreshAIStatus();
}

async function clearPrivateData() {
  if (!confirm('Delete saved resume, interview notes, profile, job details, context, and local browser data?')) {
    return;
  }
  const result = await window.electronAPI.clearPrivateData();
  if (!result.ok) {
    toast(`DELETE ERROR: ${result.message}`);
    return;
  }

  userContext = '';
  resumeName = '';
  resumeText = '';
  resumeChunkCache = { text: null, chunks: [] };
  aboutMe = '';
  jobInfo = '';
  interviewNotesName = '';
  interviewNotesText = '';
  notesChunkCache = { text: null, chunks: [] };
  projectPortfolioText = '';
  projectPortfolio = [];
  savedQAText = '';
  savedQAEntries = [];
  savedQAEmbeddingIndex = [];
  savedQAEmbeddingVersion = '';
  answerCache.clear();
  aiProvider = 'local';
  hasGroqApiKey = false;
  clearGroqApiKeyRequested = false;
  hasOpenRouterApiKey = false;
  clearOpenRouterApiKeyRequested = false;
  openRouterModels = '';
  hasGeminiApiKey = false;
  clearGeminiApiKeyRequested = false;
  conversationCtx = [];
  committedTranscript = '';
  capturedB64 = null;
  el('ctx-input').value = '';
  el('about-me-input').value = '';
  el('job-info-input').value = '';
  el('saved-qa-input').value = '';
  el('ai-provider-input').value = 'local';
  el('groq-api-key-input').value = '';
  el('groq-api-key-input').placeholder = 'gsk_...';
  el('clear-groq-key-btn').style.display = 'none';
  el('openrouter-api-key-input').value = '';
  el('openrouter-api-key-input').placeholder = 'sk-or-v1-...';
  el('openrouter-models-input').value = '';
  el('clear-openrouter-key-btn').style.display = 'none';
  el('gemini-api-key-input').value = '';
  el('gemini-api-key-input').placeholder = 'Google AI Studio key';
  el('clear-gemini-key-btn').style.display = 'none';
  updateProviderFields();
  el('q-input').value = '';
  updateResumeStatus();
  updateInterviewNotesStatus();
  updateSavedQAStatus();
  clearAll();
  toast('SAVED PERSONAL DATA DELETED');
}

async function refreshAIStatus() {
  const status = await window.electronAPI.checkAI();
  const node = el('ai-provider-status');
  if (!status.ok) {
    aiReady = false;
    const label = status.provider === 'groq'
      ? 'GROQ'
      : status.provider === 'auto'
      ? 'AUTO'
      : 'LOCAL';
    node.textContent = `${label} ERROR - ${status.message}`;
    node.style.color = 'var(--danger)';
    return;
  }
  node.textContent = status.provider === 'groq'
    ? `READY - Groq ${status.textModel}${status.installedVision ? ' / local screen ready' : ' / local screen unavailable'}`
    : status.provider === 'auto'
    ? `READY - Auto router${status.installedVision ? ' / local screen ready' : ' / local screen unavailable'}`
    : `READY - local ${status.textModel}`;
  node.style.color = 'var(--accent2)';
  aiReady = true;
}

function updateProviderFields() {
  const usesCloud = ['auto', 'groq'].includes(el('ai-provider-input').value);
  el('groq-api-key-input').disabled = !usesCloud;
  el('groq-model-input').disabled = !usesCloud;
  el('openrouter-api-key-input').disabled = !usesCloud;
  el('openrouter-models-input').disabled = !usesCloud;
  el('gemini-api-key-input').disabled = !usesCloud;
  el('gemini-model-input').disabled = !usesCloud;
}

function clearGroqKey() {
  clearGroqApiKeyRequested = true;
  hasGroqApiKey = false;
  el('groq-api-key-input').value = '';
  el('groq-api-key-input').placeholder = 'Key will be removed when settings are saved';
  el('clear-groq-key-btn').style.display = 'none';
}

function clearOpenRouterKey() {
  clearOpenRouterApiKeyRequested = true;
  hasOpenRouterApiKey = false;
  el('openrouter-api-key-input').value = '';
  el('openrouter-api-key-input').placeholder = 'Key will be removed when settings are saved';
  el('clear-openrouter-key-btn').style.display = 'none';
}

function clearGeminiKey() {
  clearGeminiApiKeyRequested = true;
  hasGeminiApiKey = false;
  el('gemini-api-key-input').value = '';
  el('gemini-api-key-input').placeholder = 'Key will be removed when settings are saved';
  el('clear-gemini-key-btn').style.display = 'none';
}

async function uploadResume() {
  try {
    const result = await window.electronAPI.selectResume();
    if (result.canceled) return;
    resumeName = result.name;
    resumeText = result.text;
    resumeChunkCache = { text: null, chunks: [] };
    warmDocumentCaches();
    updateResumeStatus();
    toast(`RESUME LOADED: ${resumeName}`);
  } catch (error) {
    toast(`RESUME ERROR: ${error.message}`);
  }
}

function clearResume() {
  resumeName = '';
  resumeText = '';
  resumeChunkCache = { text: null, chunks: [] };
  updateResumeStatus();
  toast('RESUME REMOVED');
}

function updateResumeStatus() {
  el('resume-status').textContent = resumeText
    ? `${resumeName} - ${resumeText.length.toLocaleString()} characters`
    : 'No resume loaded';
  el('clear-resume-btn').style.display = resumeText ? 'inline-block' : 'none';
}

async function uploadInterviewNotes() {
  try {
    const result = await window.electronAPI.selectInterviewNotes();
    if (result.canceled) return;
    interviewNotesName = result.name;
    interviewNotesText = result.text;
    projectPortfolioText = result.projectPortfolioText || '[]';
    projectPortfolio = parseProjectPortfolioText(projectPortfolioText);
    if (result.generatedSavedQAText) {
      savedQAText = mergeSavedQAText(savedQAText, result.generatedSavedQAText);
      savedQAEntries = parseSavedQA(savedQAText);
      el('saved-qa-input').value = savedQAText;
      savedQAEmbeddingIndex = [];
      savedQAEmbeddingVersion = '';
      warmSavedQASemanticIndex();
      updateSavedQAStatus();
    }
    notesChunkCache = { text: null, chunks: [] };
    warmDocumentCaches();
    updateInterviewNotesStatus();
    toast(`INTERVIEW MEMORY LOADED: ${interviewNotesName}`);
  } catch (error) {
    toast(`NOTES ERROR: ${error.message}`);
  }
}

function clearInterviewNotes() {
  interviewNotesName = '';
  interviewNotesText = '';
  projectPortfolioText = '';
  projectPortfolio = [];
  notesChunkCache = { text: null, chunks: [] };
  updateInterviewNotesStatus();
  toast('INTERVIEW MEMORY REMOVED');
}

function updateInterviewNotesStatus() {
  el('notes-status').textContent = interviewNotesText
    ? `${interviewNotesName} - ${interviewNotesText.length.toLocaleString()} characters, ${projectPortfolio.length} structured project${projectPortfolio.length === 1 ? '' : 's'}`
    : 'No interview notes loaded';
  el('clear-notes-btn').style.display = interviewNotesText ? 'inline-block' : 'none';
}

function updateSavedQAStatus() {
  const count = savedQAEntries.length;
  el('saved-qa-status').textContent = count
    ? `${count} saved question${count === 1 ? '' : 's'} ready for instant local matching`
    : savedQAText
    ? 'No valid entries found. Use Q: on one line and A: on the next.'
    : 'No saved questions';
  el('saved-qa-status').style.color = savedQAText && !count
    ? 'var(--danger)'
    : 'var(--muted)';
}

function warmDocumentCaches() {
  if (resumeText && resumeChunkCache.text !== resumeText) {
    resumeChunkCache = {
      text: resumeText,
      chunks: chunkDocumentText(resumeText),
    };
  }
  if (interviewNotesText && notesChunkCache.text !== interviewNotesText) {
    notesChunkCache = {
      text: interviewNotesText,
      chunks: chunkDocumentText(interviewNotesText),
    };
  }
}

function el(id) {
  return document.getElementById(id);
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function scrollBot(id) {
  const node = el(id);
  node.scrollTop = node.scrollHeight;
}

function clearEmpty(id) {
  el(id).querySelector('.empty')?.remove();
}

function setBadge(id, text, className) {
  const badge = el(id);
  badge.textContent = text;
  badge.className = `badge ${className}`;
}

function setStatus(text, dotClass) {
  el('s-txt').textContent = text;
  el('s-dot').className = `status-dot${dotClass ? ` ${dotClass}` : ''}`;
}

let toastTimer;
function toast(message) {
  const node = el('toast');
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 2200);
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeContext();
});
el('ctx-modal').addEventListener('click', (event) => {
  if (event.target === el('ctx-modal')) closeContext();
});

loadSettings()
  .then(() => warmProviders())
  .catch((error) => toast(`SETTINGS ERROR: ${error.message}`));

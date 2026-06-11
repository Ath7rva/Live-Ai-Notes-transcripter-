const {
  app,
  BrowserWindow,
  desktopCapturer,
  dialog,
  globalShortcut,
  ipcMain,
  safeStorage,
  screen,
  session,
} = require('electron');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const mammoth = require('mammoth');
const { PDFParse } = require('pdf-parse');
const { parseProjectPortfolio } = require('./shared/project-portfolio');

let mainWin = null;
let speechPipelinePromise = null;
let semanticPipelinePromise = null;
let speechTranscriptionQueue = Promise.resolve();
let groqBlockedUntil = 0;
let ollamaStartPromise = null;
const activeAIRequests = new Map();
const providerPerformance = new Map();
const openRouterModelCooldowns = new Map();
const DEFAULT_OPENROUTER_MODELS = [
  'google/gemini-3.1-flash-lite',
  'google/gemini-3.5-flash',
  '~google/gemini-flash-latest',
  'qwen/qwen3.6-flash',
  'qwen/qwen3.5-flash-02-23',
  'deepseek/deepseek-v4-flash',
  'stepfun/step-3.7-flash',
  'stepfun/step-3.5-flash',
  'z-ai/glm-5-turbo',
  'z-ai/glm-4.7-flash',
  'inclusionai/ling-2.6-flash',
  'bytedance-seed/seed-1.6-flash',
  'xiaomi/mimo-v2-flash',
  'openai/gpt-5.4-nano',
  'openai/gpt-5.4-mini',
  '~openai/gpt-mini-latest',
  'openai/gpt-5.1-codex-mini',
  'mistralai/ministral-3b-2512',
  'mistralai/ministral-8b-2512',
  'mistralai/ministral-14b-2512',
  'mistralai/mistral-small-2603',
  'microsoft/phi-4-mini-instruct',
  'amazon/nova-2-lite-v1',
  'minimax/minimax-m3',
  'minimax/minimax-m2.7',
  'minimax/minimax-m2.5',
  'minimax/minimax-m2.1',
  'minimax/minimax-m2',
  'moonshotai/kimi-k2.6',
  'moonshotai/kimi-k2.5',
  '~moonshotai/kimi-latest',
  'qwen/qwen3.7-plus',
  'qwen/qwen3.6-plus',
  'qwen/qwen3.5-plus-20260420',
  'qwen/qwen3.5-plus-02-15',
  'qwen/qwen3.6-27b',
  'qwen/qwen3.5-27b',
  'qwen/qwen3.5-9b',
  'qwen/qwen3-next-80b-a3b-instruct',
  'qwen/qwen3-next-80b-a3b-instruct:free',
  'qwen/qwen-plus-2025-07-28',
  'qwen/qwen3-coder-flash',
  'qwen/qwen3-coder-next',
  'deepseek/deepseek-chat-v3.1',
  'deepseek/deepseek-v3.2',
  'deepseek/deepseek-v3.2-exp',
  'deepseek/deepseek-v3.1-terminus',
  'z-ai/glm-5.1',
  'z-ai/glm-5',
  'z-ai/glm-4.7',
  'z-ai/glm-4.6',
  'mistralai/mistral-medium-3.1',
  'mistralai/mistral-medium-3-5',
  'openai/gpt-5.1-chat',
  'openai/gpt-5.2-chat',
  'openai/gpt-5.3-chat',
  'openai/gpt-chat-latest',
  'nvidia/llama-3.3-nemotron-super-49b-v1.5',
  'google/gemma-4-26b-a4b-it',
  'google/gemma-4-31b-it',
];
const SENSITIVE_SETTING_KEYS = [
  'context',
  'resumeName',
  'resumeText',
  'aboutMe',
  'jobInfo',
  'interviewNotesName',
  'interviewNotesText',
  'projectPortfolioText',
  'savedQAText',
  'groqApiKey',
  'openRouterApiKey',
  'geminiApiKey',
];

function getSettingsPath() {
  return path.join(app.getPath('userData'), 'settings.json');
}

function readSettings() {
  try {
    const stored = JSON.parse(fs.readFileSync(getSettingsPath(), 'utf8'));
    if (!stored.encryptedPrivateData) {
      if (
        safeStorage.isEncryptionAvailable()
        && SENSITIVE_SETTING_KEYS.some((key) => Object.hasOwn(stored, key))
      ) {
        writeSettings(stored);
      }
      return stored;
    }
    if (!safeStorage.isEncryptionAvailable()) return stored;
    const decrypted = safeStorage.decryptString(
      Buffer.from(stored.encryptedPrivateData, 'base64'),
    );
    return {
      ...stored,
      ...JSON.parse(decrypted),
    };
  } catch {
    return {};
  }
}

function writeSettings(settings) {
  const publicSettings = { ...settings };
  const privateSettings = {};
  for (const key of SENSITIVE_SETTING_KEYS) {
    privateSettings[key] = String(publicSettings[key] || '');
    delete publicSettings[key];
  }

  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Windows protected storage is unavailable. Private settings were not saved.');
  }

  publicSettings.encryptedPrivateData = safeStorage
    .encryptString(JSON.stringify(privateSettings))
    .toString('base64');
  fs.mkdirSync(path.dirname(getSettingsPath()), { recursive: true });
  fs.writeFileSync(
    getSettingsPath(),
    JSON.stringify(publicSettings, null, 2),
    { encoding: 'utf8', mode: 0o600 },
  );
}

function getLocalOllamaUrl(value) {
  const fallback = 'http://127.0.0.1:11434';
  try {
    const url = new URL(String(value || fallback));
    const localHosts = new Set(['127.0.0.1', 'localhost', '[::1]']);
    if (url.protocol !== 'http:' || !localHosts.has(url.hostname)) return fallback;
    return url.origin;
  } catch {
    return fallback;
  }
}

function getTextModel(settings) {
  if (Number(settings.answerStyleVersion || 0) < 2) return 'gemma3:4b';
  return settings.ollamaTextModel || 'gemma3:4b';
}

function getAIProvider(settings) {
  if (settings.aiProvider === 'groq') return 'groq';
  if (settings.aiProvider === 'auto') return 'auto';
  return 'local';
}

function getOpenRouterModels(settings) {
  const saved = String(settings.openRouterModels || '')
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  const unique = [];
  for (const model of saved.length ? saved : DEFAULT_OPENROUTER_MODELS) {
    if (!unique.includes(model)) unique.push(model);
  }
  return unique;
}

function markGroqTemporarilyUnavailable(message, fallbackSeconds) {
  const text = String(message || '');
  let seconds = fallbackSeconds;
  const afterTryAgain = text.split(/try again in/i)[1] || '';
  const durationParts = [...afterTryAgain.matchAll(/([\d.]+)\s*(ms|h|hr|hrs|m|min|mins|s|sec|secs)/gi)];
  if (durationParts.length) {
    seconds = durationParts.reduce((total, match) => {
      const value = Number(match[1]);
      const unit = match[2].toLowerCase();
      if (unit === 'ms') return total + value / 1000;
      if (unit.startsWith('h')) return total + value * 3600;
      if (unit.startsWith('m')) return total + value * 60;
      return total + value;
    }, 0);
  }
  groqBlockedUntil = Math.max(
    groqBlockedUntil,
    Date.now() + Math.max(5, seconds) * 1000,
  );
}

async function warmLocalTextModel() {
  const settings = readSettings();
  const baseUrl = getLocalOllamaUrl(settings.ollamaUrl);
  await ensureLocalOllamaAvailable(settings, baseUrl, getTextModel(settings));
  await fetch(`${baseUrl}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: getTextModel(settings),
      prompt: '',
      stream: false,
      keep_alive: '30m',
      options: { num_ctx: 3072 },
    }),
    signal: AbortSignal.timeout(60000),
  });
}

async function ensureLocalOllamaAvailable(settings, baseUrl, model) {
  const firstCheck = await readOllamaTags(baseUrl).catch(() => null);
  if (hasOllamaModel(firstCheck, model)) return firstCheck;
  if (firstCheck && !hasOllamaModel(firstCheck, model)) {
    throw new Error(`Local Ollama model "${model}" is not installed. Install it with: ollama pull ${model}`);
  }

  await startOllamaIfInstalled();
  const tags = await waitForOllama(baseUrl, 9000);
  if (!hasOllamaModel(tags, model)) {
    throw new Error(`Local Ollama started, but model "${model}" is not installed. Install it with: ollama pull ${model}`);
  }
  return tags;
}

async function readOllamaTags(baseUrl, timeoutMs = 2500) {
  const response = await fetch(`${baseUrl}/api/tags`, {
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`Ollama returned ${response.status}`);
  return response.json();
}

function hasOllamaModel(tags, model) {
  if (!tags || !model) return false;
  const installedModels = tags.models?.map((item) => item.name || item.model || '') || [];
  return installedModels.some((name) => name === model || name === `${model}:latest`);
}

async function waitForOllama(baseUrl, timeoutMs) {
  const startedAt = Date.now();
  let lastError = null;
  while (Date.now() - startedAt < timeoutMs) {
    try {
      return await readOllamaTags(baseUrl, 1500);
    } catch (error) {
      lastError = error;
      await sleep(400);
    }
  }
  throw new Error(`Local Ollama is not running at ${baseUrl}. Start Ollama and try again. Last error: ${lastError?.message || 'connection failed'}`);
}

async function startOllamaIfInstalled() {
  if (ollamaStartPromise) return ollamaStartPromise;
  ollamaStartPromise = (async () => {
    const exePath = getOllamaExePath();
    if (!exePath || !fs.existsSync(exePath)) {
      throw new Error('Local Ollama is not installed or was not found in the usual Windows location.');
    }
    const child = spawn(exePath, ['serve'], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.unref();
    await sleep(500);
  })().finally(() => {
    ollamaStartPromise = null;
  });
  return ollamaStartPromise;
}

function getOllamaExePath() {
  const localAppData = process.env.LOCALAPPDATA || '';
  return path.join(localAppData, 'Programs', 'Ollama', 'ollama.exe');
}

async function extractDocumentText(filePath, maxLength) {
  const extension = path.extname(filePath).toLowerCase();
  const buffer = fs.readFileSync(filePath);
  let text = '';

  if (extension === '.pdf') {
    const parser = new PDFParse({ data: buffer });
    try {
      text = (await parser.getText()).text;
    } finally {
      await parser.destroy();
    }
  } else if (extension === '.docx') {
    text = (await mammoth.extractRawText({ buffer })).value;
  } else {
    text = buffer.toString('utf8');
  }

  return text
    .replace(/\u0000/g, '')
    .replace(/\s+\n/g, '\n')
    .trim()
    .slice(0, maxLength);
}

async function importInterviewNotesFromCommandLine() {
  const prefix = '--import-interview-notes=';
  const argument = process.argv.find((value) => value.startsWith(prefix));
  if (!argument) return false;

  const filePath = argument.slice(prefix.length).replace(/^"|"$/g, '');
  const text = await extractDocumentText(filePath, 60000);
  if (!text) throw new Error('No readable text was found in the interview notes.');
  writeSettings({
    ...readSettings(),
    interviewNotesName: path.basename(filePath),
    interviewNotesText: text,
    projectPortfolioText: serializeProjectPortfolio(text),
  });
  return true;
}

async function importSavedQAFromNotesCommandLine() {
  const prefix = '--import-saved-qa-notes=';
  const argument = process.argv.find((value) => value.startsWith(prefix));
  if (!argument) return false;

  const filePath = argument.slice(prefix.length).replace(/^"|"$/g, '');
  const text = await extractDocumentText(filePath, 120000);
  const generated = convertInterviewNotesToSavedQA(text);
  if (!generated) throw new Error('No interview question-and-answer sections were found.');
  const settings = readSettings();
  const existingSavedQA = removeBroadProjectAliases(settings.savedQAText || '');
  writeSettings({
    ...settings,
    interviewNotesName: path.basename(filePath),
    interviewNotesText: text.slice(0, 60000),
    projectPortfolioText: serializeProjectPortfolio(text),
    savedQAText: mergeSavedQAText(existingSavedQA, generated),
  });
  return true;
}

function writeSavedQAVerificationFromCommandLine() {
  const prefix = '--saved-qa-report=';
  const argument = process.argv.find((value) => value.startsWith(prefix));
  if (!argument) return false;
  const reportPath = argument.slice(prefix.length).replace(/^"|"$/g, '');
  const text = String(readSettings().savedQAText || '');
  const projects = parseStoredProjectPortfolio(readSettings().projectPortfolioText);
  fs.writeFileSync(reportPath, JSON.stringify({
    count: [...text.matchAll(/(?:^|\n)\s*(?:Q|Question)\s*:/gi)].length,
    hasSelfIntroduction: /Introduce yourself/i.test(text),
    hasReact: /What is React/i.test(text),
    hasHelmetProject: /Helmet Detector/i.test(text),
    hasBroadProjectAlias: /(?:Q|Question)\s*:[^\n]*\bTell me about your projects\b/i.test(text),
    projectCount: projects.length,
    projectNames: projects.map((project) => project.name),
  }));
  return true;
}

function convertInterviewNotesToSavedQA(text) {
  const normalized = String(text || '').replace(/\r/g, '');
  const entries = [];
  const partOne = normalized.match(
    /(?:PART 1\s*[^\n]*\n|TELL ME ABOUT YOURSELF\s*\n)([\s\S]*?)(?=\nPART 2\b)/i,
  );
  if (partOne) {
    const answer = cleanImportedAnswer(partOne[1]);
    if (answer) {
      entries.push({
        question: 'Tell me about yourself',
        aliases: [
          'Introduce yourself',
          'Walk me through your background',
          'Give me a brief introduction',
          'Tell us something about yourself',
        ],
        answer,
      });
    }
  }

  const matches = [...normalized.matchAll(
    /(?:^|\n)(?:[^\n]*?\bTRAP:\s*)?(?:Q(?:\d+)?|Question)\s*:\s*(.+?)\n([\s\S]*?)(?=\n(?:[^\n]*?\bTRAP:\s*)?(?:Q(?:\d+)?|Question)\s*:|\nPART\s+\d+\b|\nQUICK CHEAT SHEET\b|\nFINAL MINDSET\b|$)/gi,
  )];
  for (const match of matches) {
    const answer = cleanImportedAnswer(match[2]);
    const question = normalizeImportedQuestionTitle(match[1].trim(), answer);
    if (!question || !answer) continue;
    entries.push({
      question,
      aliases: getImportedQuestionAliases(question),
      answer,
    });
  }

  const seen = new Set();
  return entries
    .filter((entry) => {
      const key = normalizeImportedQuestion(entry.question);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((entry) => {
      const questions = [entry.question, ...entry.aliases].join(' | ');
      return `Q: ${questions}\nA: ${entry.answer}`;
    })
    .join('\n\n');
}

function serializeProjectPortfolio(text) {
  return JSON.stringify(parseProjectPortfolio(text));
}

function parseStoredProjectPortfolio(value) {
  try {
    const parsed = JSON.parse(String(value || '[]'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normalizeImportedQuestionTitle(question, answer) {
  if (
    normalizeImportedQuestion(question) === 'explain this project'
    && /number plate|helmet|opencv|computer vision/i.test(answer)
  ) {
    return 'Explain your Vehicle Number Plate and Helmet Detector project.';
  }
  return question;
}

function cleanImportedAnswer(value) {
  return String(value || '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => {
      return line
        && !/^(?:PART\s+\d+|PROJECT\s+\d+|Use these when|NEVER say|You've built|Good luck|CODING QUESTIONS|WHAT TO SAY|QUICK CHEAT SHEET|FINAL MINDSET)/i.test(line)
        && !/^[\u26A0\uD83D\uDCA1]/u.test(line)
        && !/(?:FOLLOW-UP BAIT|TRAP:|DO NOT say|Keep it 60|Mention your projects naturally|Know this|First impression)/i.test(line);
    })
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function getImportedQuestionAliases(question) {
  const normalized = normalizeImportedQuestion(question);
  const groups = [
    [
      ['educational background', 'education'],
      ['Tell me about your education', 'Describe your academic background'],
    ],
    [
      ['internship at orbit', 'internship'],
      ['Tell me about your internship', 'Describe your internship experience', 'What did you do during your internship'],
    ],
    [
      ['exactly was your contribution', 'your contribution'],
      ['What was your role', 'What work did you personally do', 'What did you contribute'],
    ],
    [
      ['ai interview platform'],
      ['Tell me about your AI Interview Platform', 'Describe your interview project'],
    ],
    [
      ['react js and why', 'what is react'],
      ['What is React', 'Explain React', 'Why use React'],
    ],
    [
      ['biggest weakness'],
      ['What are your weaknesses', 'Tell me one weakness', 'What area are you improving'],
    ],
    [
      ['why should we hire'],
      ['Why should we select you', 'Why are you a good fit', 'What makes you the right candidate'],
    ],
    [
      ['where do you see yourself'],
      ['What are your career goals', 'Where do you want to be in the future'],
    ],
  ];
  for (const [needles, aliases] of groups) {
    if (needles.some((needle) => normalized.includes(needle))) return aliases;
  }
  return [];
}

function mergeSavedQAText(existing, incoming) {
  let current = String(existing || '').trim();
  if (!current) return incoming;
  const blocks = String(incoming || '').split(/\n{2,}(?=Q:\s*)/);
  const additions = [];
  for (const block of blocks) {
    const questionLine = block.match(/^Q:\s*([^\n]+)/i)?.[1] || '';
    const incomingQuestions = questionLine.split('|').map((question) => question.trim());
    const incomingNormalized = incomingQuestions.map(normalizeImportedQuestion);
    const existingLines = [...current.matchAll(/(?:^|\n)\s*(?:Q|Question)\s*:\s*([^\n]+)/gi)];
    const matchingLine = existingLines.find((match) => {
      const existingNormalized = match[1].split('|').map(normalizeImportedQuestion);
      return incomingNormalized.some((question) => existingNormalized.includes(question));
    });
    if (!matchingLine) {
      additions.push(block);
      continue;
    }
    const existingQuestions = matchingLine[1].split('|').map((question) => question.trim());
    const mergedQuestions = [...existingQuestions];
    const mergedNormalized = new Set(existingQuestions.map(normalizeImportedQuestion));
    for (const question of incomingQuestions) {
      const normalized = normalizeImportedQuestion(question);
      if (!mergedNormalized.has(normalized)) {
        mergedQuestions.push(question);
        mergedNormalized.add(normalized);
      }
    }
    current = current.replace(
      matchingLine[1],
      mergedQuestions.join(' | '),
    );
  }
  return [current, ...additions].filter(Boolean).join('\n\n');
}

function removeBroadProjectAliases(value) {
  const broadAliases = new Set([
    'tell me about your projects',
    'describe your projects',
    'walk me through your projects',
    'what projects have you built',
    'which projects have you worked on',
  ]);
  return String(value || '')
    .split(/\n{2,}(?=(?:Q|Question)\s*:)/i)
    .map((block) => {
      const match = block.match(/^((?:Q|Question)\s*:\s*)([^\n]+)/i);
      if (!match) return block;
      const questions = match[2]
        .split('|')
        .map((question) => question.trim())
        .filter((question) => !broadAliases.has(normalizeImportedQuestion(question)));
      if (!questions.length) return '';
      return block.replace(match[0], `${match[1]}${questions.join(' | ')}`);
    })
    .filter(Boolean)
    .join('\n\n')
    .trim();
}

function normalizeImportedQuestion(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+#.]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function getSpeechPipeline() {
  if (!speechPipelinePromise) {
    speechPipelinePromise = (async () => {
      const { pipeline } = await import('@huggingface/transformers');
      const transcriber = await pipeline(
        'automatic-speech-recognition',
        'Xenova/whisper-tiny',
        {
          cache_dir: path.join(
            app.getPath('appData'),
            'InterviewPracticeHUD',
            'whisper-models',
          ),
          local_files_only: true,
          dtype: 'q8',
        },
      );
      if (!transcriber?.processor?.feature_extractor) {
        throw new Error('The local Whisper processor did not initialize correctly.');
      }
      return transcriber;
    })().catch((error) => {
      speechPipelinePromise = null;
      throw error;
    });
  }
  return speechPipelinePromise;
}

async function getSemanticPipeline() {
  if (!semanticPipelinePromise) {
    semanticPipelinePromise = (async () => {
      const { pipeline } = await import('@huggingface/transformers');
      return pipeline(
        'feature-extraction',
        'Xenova/all-MiniLM-L6-v2',
        {
          cache_dir: path.join(
            app.getPath('appData'),
            'InterviewPracticeHUD',
            'semantic-models',
          ),
          local_files_only: false,
          dtype: 'q8',
        },
      );
    })().catch((error) => {
      semanticPipelinePromise = null;
      throw error;
    });
  }
  return semanticPipelinePromise;
}

function createMainWindow() {
  const { width } = screen.getPrimaryDisplay().workAreaSize;

  mainWin = new BrowserWindow({
    width: 900,
    height: 600,
    x: width - 920,
    y: 20,
    frame: false,
    transparent: false,
    backgroundColor: '#000000',
    alwaysOnTop: true,
    skipTaskbar: false,
    resizable: true,
    hasShadow: false,
    focusable: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      devTools: !app.isPackaged,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  mainWin.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWin.webContents.on('will-navigate', (event) => {
    event.preventDefault();
  });
  mainWin.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWin.setAlwaysOnTop(true, 'floating');
  mainWin.on('closed', () => {
    mainWin = null;
  });
}

app.whenReady().then(async () => {
  session.defaultSession.setPermissionCheckHandler((webContents, permission) => {
    return permission === 'media' && webContents?.getURL().startsWith('file://');
  });
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const isLocalApp = webContents?.getURL().startsWith('file://');
    callback(isLocalApp && permission === 'media');
  });

  session.defaultSession.setDisplayMediaRequestHandler(async (_, callback) => {
    try {
      const sources = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: { width: 0, height: 0 },
      });
      callback({
        video: sources[0],
        audio: process.platform === 'win32' ? 'loopback' : undefined,
      });
    } catch {
      callback({});
    }
  });

  try {
    const importedNotes = await importInterviewNotesFromCommandLine();
    const importedSavedQA = await importSavedQAFromNotesCommandLine();
    const wroteSavedQAReport = writeSavedQAVerificationFromCommandLine();
    if (
      (importedNotes || importedSavedQA || wroteSavedQAReport)
      && process.argv.includes('--quit-after-import')
    ) {
      app.quit();
      return;
    }
  } catch (error) {
    console.error('Unable to import interview notes:', error);
  }

  createMainWindow();
  warmLocalTextModel().catch((error) => {
    console.error('Unable to warm local text model:', error);
  });
  getSpeechPipeline()
    .then(() => {
      mainWin?.webContents.send('stt-status', { ready: true });
      return getSemanticPipeline().catch((error) => {
        console.error('Unable to warm local semantic model:', error);
      });
    })
    .catch((error) => {
      mainWin?.webContents.send('stt-status', {
        ready: false,
        message: error.message,
      });
    });

  globalShortcut.register('CommandOrControl+Shift+A', () => {
    mainWin?.webContents.send('trigger-screen-analyze');
  });

  globalShortcut.register('CommandOrControl+Shift+M', () => {
    mainWin?.webContents.send('trigger-mic-toggle');
  });

  globalShortcut.register('CommandOrControl+Shift+Enter', () => {
    mainWin?.webContents.send('trigger-speech-send');
  });

  globalShortcut.register('CommandOrControl+Shift+Q', () => app.quit());
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.on('close-app', () => app.quit());
ipcMain.on('minimize-app', () => mainWin?.minimize());

ipcMain.handle('get-settings', () => {
  const settings = readSettings();
  return {
    context: settings.context || '',
    language: settings.language || 'en-US',
    fontSize: settings.fontSize || 12,
    ollamaUrl: getLocalOllamaUrl(settings.ollamaUrl),
    ollamaTextModel: getTextModel(settings),
    ollamaVisionModel: settings.ollamaVisionModel || 'gemma3:4b',
    aiProvider: getAIProvider(settings),
    groqModel: settings.groqModel || 'llama-3.3-70b-versatile',
    hasGroqApiKey: Boolean(settings.groqApiKey),
    openRouterModels: getOpenRouterModels(settings).join('\n'),
    hasOpenRouterApiKey: Boolean(settings.openRouterApiKey),
    geminiModel: settings.geminiModel || 'gemini-2.5-flash',
    hasGeminiApiKey: Boolean(settings.geminiApiKey),
    resumeName: settings.resumeName || '',
    resumeText: settings.resumeText || '',
    aboutMe: settings.aboutMe || '',
    jobInfo: settings.jobInfo || '',
    interviewNotesName: settings.interviewNotesName || '',
    interviewNotesText: settings.interviewNotesText || '',
    projectPortfolioText: settings.projectPortfolioText || '',
    savedQAText: settings.savedQAText || '',
  };
});

ipcMain.handle('save-settings', (_, nextSettings) => {
  const currentSettings = readSettings();
  writeSettings({
    context: String(nextSettings.context || ''),
    language: String(nextSettings.language || 'en-US'),
    fontSize: Number(nextSettings.fontSize) || 12,
    ollamaUrl: getLocalOllamaUrl(nextSettings.ollamaUrl),
    ollamaTextModel: String(nextSettings.ollamaTextModel || 'gemma3:4b').trim(),
    answerStyleVersion: 2,
    ollamaVisionModel: String(nextSettings.ollamaVisionModel || 'gemma3:4b').trim(),
    aiProvider: ['auto', 'groq', 'local'].includes(nextSettings.aiProvider)
      ? nextSettings.aiProvider
      : 'local',
    groqModel: String(nextSettings.groqModel || 'llama-3.3-70b-versatile').trim(),
    groqApiKey: nextSettings.clearGroqApiKey
      ? ''
      : String(nextSettings.groqApiKey || currentSettings.groqApiKey || '').trim(),
    openRouterModels: String(nextSettings.openRouterModels || DEFAULT_OPENROUTER_MODELS.join('\n')).trim(),
    openRouterApiKey: nextSettings.clearOpenRouterApiKey
      ? ''
      : String(nextSettings.openRouterApiKey || currentSettings.openRouterApiKey || '').trim(),
    geminiModel: String(nextSettings.geminiModel || 'gemini-2.5-flash').trim(),
    geminiApiKey: nextSettings.clearGeminiApiKey
      ? ''
      : String(nextSettings.geminiApiKey || currentSettings.geminiApiKey || '').trim(),
    resumeName: String(nextSettings.resumeName || ''),
    resumeText: String(nextSettings.resumeText || '').slice(0, 20000),
    aboutMe: String(nextSettings.aboutMe || '').slice(0, 8000),
    jobInfo: String(nextSettings.jobInfo || '').slice(0, 8000),
    interviewNotesName: String(nextSettings.interviewNotesName || ''),
    interviewNotesText: String(nextSettings.interviewNotesText || '').slice(0, 60000),
    projectPortfolioText: String(nextSettings.projectPortfolioText || '').slice(0, 60000),
    savedQAText: removeBroadProjectAliases(
      String(nextSettings.savedQAText || '').slice(0, 120000),
    ),
  });
  warmLocalTextModel().catch((error) => {
    console.error('Unable to warm local text model:', error);
  });
  return { ok: true };
});

ipcMain.handle('clear-private-data', async () => {
  try {
    fs.rmSync(getSettingsPath(), { force: true });
    await session.defaultSession.clearStorageData();
    await session.defaultSession.clearCache();
    return { ok: true };
  } catch (error) {
    return { ok: false, message: error.message };
  }
});

ipcMain.handle('select-resume', async () => {
  const result = await dialog.showOpenDialog(mainWin, {
    title: 'Select resume',
    properties: ['openFile'],
    filters: [
      { name: 'Resume files', extensions: ['pdf', 'docx', 'txt', 'md'] },
    ],
  });
  if (result.canceled || !result.filePaths[0]) return { canceled: true };

  const filePath = result.filePaths[0];
  const text = await extractDocumentText(filePath, 20000);
  if (!text) throw new Error('No readable text was found in this resume.');
  return {
    canceled: false,
    name: path.basename(filePath),
    text,
  };
});

ipcMain.handle('select-interview-notes', async () => {
  const result = await dialog.showOpenDialog(mainWin, {
    title: 'Select interview notes',
    properties: ['openFile'],
    filters: [
      { name: 'Interview notes', extensions: ['pdf', 'docx', 'txt', 'md'] },
    ],
  });
  if (result.canceled || !result.filePaths[0]) return { canceled: true };

  const filePath = result.filePaths[0];
  const text = await extractDocumentText(filePath, 60000);
  if (!text) throw new Error('No readable text was found in these interview notes.');
  return {
    canceled: false,
    name: path.basename(filePath),
    text,
    projectPortfolioText: serializeProjectPortfolio(text),
    generatedSavedQAText: convertInterviewNotesToSavedQA(text),
  };
});

ipcMain.handle('check-stt', async () => {
  try {
    await getSpeechPipeline();
    return { ready: true };
  } catch (error) {
    return { ready: false, message: error.message };
  }
});

ipcMain.handle('warm-ai', async () => {
  const settings = readSettings();
  const checks = [];
  if (settings.groqApiKey) {
    checks.push(fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${settings.groqApiKey}` },
      signal: AbortSignal.timeout(3500),
    }));
  }
  if (settings.openRouterApiKey) {
    checks.push(fetch('https://openrouter.ai/api/v1/models', {
      headers: { Authorization: `Bearer ${settings.openRouterApiKey}` },
      signal: AbortSignal.timeout(3500),
    }));
  }
  if (settings.geminiApiKey) {
    checks.push(fetch('https://generativelanguage.googleapis.com/v1beta/models', {
      headers: { 'x-goog-api-key': settings.geminiApiKey },
      signal: AbortSignal.timeout(3500),
    }));
  }
  checks.push(readOllamaTags(getLocalOllamaUrl(settings.ollamaUrl), 2000));
  await Promise.allSettled(checks);
  return { ok: true };
});

ipcMain.handle('cancel-ai', (_, requestId) => {
  const controller = activeAIRequests.get(String(requestId || ''));
  if (!controller) return { canceled: false };
  controller.abort();
  activeAIRequests.delete(String(requestId));
  return { canceled: true };
});

ipcMain.handle('transcribe-audio', async (_, payload) => {
  const job = speechTranscriptionQueue.then(async () => {
    const samples = new Float32Array(payload.audio);
    if (samples.length < 1600) return { text: '' };

    const transcriber = await getSpeechPipeline();
    const languageMap = {
      'en-US': 'english',
      'en-GB': 'english',
      'en-IN': 'english',
      'hi-IN': 'hindi',
    };
    const result = await transcriber(samples, {
      language: languageMap[payload.language] || 'english',
      task: 'transcribe',
      chunk_length_s: 20,
      stride_length_s: 3,
    });
    return { text: String(result.text || '').trim() };
  });
  speechTranscriptionQueue = job.catch(() => {});
  return job;
});

ipcMain.handle('embed-texts', async (_, payload) => {
  const texts = Array.isArray(payload?.texts)
    ? payload.texts.map((text) => String(text || '').slice(0, 500)).filter(Boolean)
    : [];
  if (!texts.length) return { embeddings: [] };
  const embedder = await getSemanticPipeline();
  const output = await embedder(texts, {
    pooling: 'mean',
    normalize: true,
  });
  return { embeddings: output.tolist() };
});

ipcMain.handle('check-ai', async () => {
  const settings = readSettings();
  const provider = getAIProvider(settings);
  const baseUrl = getLocalOllamaUrl(settings.ollamaUrl);
  const textModel = getTextModel(settings);
  const visionModel = settings.ollamaVisionModel || 'gemma3:4b';
  const groqModel = settings.groqModel || 'llama-3.3-70b-versatile';

  let installedText = false;
  let installedVision = false;
  let localMessage = '';
  try {
    const data = await readOllamaTags(baseUrl, 3000);
    installedText = (provider === 'local' || provider === 'auto') && hasOllamaModel(data, textModel);
    installedVision = hasOllamaModel(data, visionModel);
  } catch (error) {
    localMessage = error.message;
  }

  if (provider === 'groq') {
    if (!settings.groqApiKey) {
      return {
        ok: false,
        provider,
        installedText: false,
        installedVision,
        textModel: groqModel,
        visionModel,
        message: 'Add a Groq API key in Settings.',
      };
    }
    installedText = true;
  }

  if (provider === 'auto' && (settings.groqApiKey || settings.openRouterApiKey || settings.geminiApiKey)) {
    installedText = true;
  }

  return {
    ok: installedText,
    provider,
    installedText,
    installedVision,
    textModel: provider === 'groq' || provider === 'auto' ? groqModel : textModel,
    visionModel,
    message: installedText ? localMessage : localMessage || 'Configured text model is unavailable.',
  };
});

ipcMain.handle('request-ai', async (event, payload) => {
  const requestId = String(payload.requestId || '');
  activeAIRequests.get(requestId)?.abort();
  const controller = new AbortController();
  activeAIRequests.set(requestId, controller);
  payload = { ...payload, signal: controller.signal };
  const requestStartedAt = Date.now();
  let firstTokenRecorded = false;
  const settings = readSettings();
  const provider = getAIProvider(settings);
  const baseUrl = getLocalOllamaUrl(settings.ollamaUrl);
  const canUseOpenRouter = Boolean(settings.openRouterApiKey) && !payload.hasImage;
  const canUseGemini = Boolean(settings.geminiApiKey) && !payload.hasImage;
  const preferredBackup = chooseFastestHealthyBackup(canUseOpenRouter, canUseGemini);
  const preferredGroq = (provider === 'groq' || provider === 'auto') && !payload.hasImage && Boolean(settings.groqApiKey);
  const preferredOpenRouter = provider === 'auto' && !settings.groqApiKey && preferredBackup === 'openrouter';
  const preferredGemini = provider === 'auto' && !settings.groqApiKey && preferredBackup === 'gemini';
  const groqBlocked = preferredGroq && Date.now() < groqBlockedUntil;
  const useGroqFirst = preferredGroq && !groqBlocked;

  try {
    event.sender.send('ai-stage', { requestId, stage: 'ROUTING' });
    if (provider === 'groq' && !settings.groqApiKey) {
      throw new Error('Add a Groq API key in Settings.');
    }

    let usedProvider = useGroqFirst ? 'groq' : preferredOpenRouter ? 'openrouter-fallback' : preferredGemini ? 'gemini-fallback' : 'ollama';
    let response;

    if (preferredOpenRouter) {
      event.sender.send('ai-provider-note', {
        message: 'Auto mode is using OpenRouter backup.',
      });
      const result = await requestOpenRouterWithRotation(settings, payload, event).catch(async () => {
        if (canUseGemini) {
          usedProvider = 'gemini-fallback';
          event.sender.send('ai-provider-note', {
            message: 'OpenRouter failed. Using Gemini backup.',
          });
          return { response: await requestGemini(settings, payload) };
        }
        usedProvider = 'ollama-fallback';
        event.sender.send('ai-provider-note', {
          message: 'OpenRouter failed. Using local model.',
        });
        return { response: await requestLocalOllamaText(settings, payload, baseUrl) };
      });
      response = result.response;
    } else if (preferredGemini) {
      event.sender.send('ai-provider-note', {
        message: 'Auto mode is using Gemini backup.',
      });
      response = await requestGemini(settings, payload).catch(async () => {
        usedProvider = 'ollama-fallback';
        event.sender.send('ai-provider-note', {
          message: 'Gemini backup failed. Using local model.',
        });
        return requestLocalOllamaText(settings, payload, baseUrl);
      });
    } else if (groqBlocked && canUseOpenRouter) {
      usedProvider = 'openrouter-fallback';
      event.sender.send('ai-provider-note', {
        message: 'Groq is still rate-limited. Using OpenRouter backup.',
      });
      const result = await requestOpenRouterWithRotation(settings, payload, event).catch(async () => {
        if (canUseGemini) {
          usedProvider = 'gemini-fallback';
          event.sender.send('ai-provider-note', {
            message: 'OpenRouter failed. Using Gemini backup.',
          });
          return { response: await requestGemini(settings, payload) };
        }
        usedProvider = 'ollama-fallback';
        event.sender.send('ai-provider-note', {
          message: 'OpenRouter failed. Using local model.',
        });
        return { response: await requestLocalOllamaText(settings, payload, baseUrl) };
      });
      response = result.response;
    } else if (groqBlocked && canUseGemini) {
      usedProvider = 'gemini-fallback';
      event.sender.send('ai-provider-note', {
        message: 'Groq is still rate-limited. Using Gemini backup.',
      });
      response = await requestGemini(settings, payload).catch(async () => {
        usedProvider = 'ollama-fallback';
        event.sender.send('ai-provider-note', {
          message: 'Gemini backup failed. Using local model.',
        });
        return requestLocalOllamaText(settings, payload, baseUrl);
      });
    } else if (groqBlocked) {
      usedProvider = 'ollama-fallback';
      event.sender.send('ai-provider-note', {
        message: 'Groq is still rate-limited. Using local model.',
      });
      response = await requestLocalOllamaText(settings, payload, baseUrl);
    } else if (useGroqFirst) {
      const cloudResult = await requestGroqWithBackupRace(settings, payload, event, canUseOpenRouter, canUseGemini)
        .catch(async (error) => {
        markGroqTemporarilyUnavailable(error.message, 60);
        if (canUseOpenRouter) {
          event.sender.send('ai-provider-note', {
            message: 'Groq connection failed. Using OpenRouter backup.',
          });
          return requestOpenRouterWithRotation(settings, payload, event)
            .then((result) => ({ usedProvider: 'openrouter-fallback', response: result.response }))
            .catch(async () => {
              if (canUseGemini) {
                event.sender.send('ai-provider-note', {
                  message: 'OpenRouter failed. Using Gemini backup.',
                });
                return { usedProvider: 'gemini-fallback', response: await requestGemini(settings, payload) };
              }
              event.sender.send('ai-provider-note', {
                message: 'OpenRouter failed. Using local model.',
              });
              return { usedProvider: 'ollama-fallback', response: await requestLocalOllamaText(settings, payload, baseUrl) };
            });
        }
        if (canUseGemini) {
          event.sender.send('ai-provider-note', {
            message: 'Groq connection failed. Using Gemini backup.',
          });
          return { usedProvider: 'gemini-fallback', response: await requestGemini(settings, payload) };
        }

        event.sender.send('ai-provider-note', {
          message: 'Groq failed and no Gemini key is saved. Using local model.',
        });
        return { usedProvider: 'ollama-fallback', response: await requestLocalOllamaText(settings, payload, baseUrl) };
      });
      usedProvider = cloudResult.usedProvider;
      response = cloudResult.response;
    } else {
      response = await requestLocalOllamaText(settings, payload, baseUrl);
    }

    if (!response.ok && usedProvider === 'groq') {
      recordProviderFailure('groq', response.status === 429 ? 10 * 60 * 1000 : 60000);
      const error = await response.json().catch(() => ({}));
      const message = typeof error.error === 'string'
        ? error.error
        : error.error?.message;
      if (response.status === 429 || /rate limit|try again/i.test(String(message))) {
        markGroqTemporarilyUnavailable(message, 10 * 60);
      }
      if (canUseOpenRouter) {
        usedProvider = 'openrouter-fallback';
        event.sender.send('ai-provider-note', {
          message: 'Groq is unavailable. Using OpenRouter backup.',
        });
        response = (await requestOpenRouterWithRotation(settings, payload, event).catch(async () => {
          if (canUseGemini) {
            usedProvider = 'gemini-fallback';
            event.sender.send('ai-provider-note', {
              message: 'OpenRouter failed. Using Gemini backup.',
            });
            return { response: await requestGemini(settings, payload) };
          }
          usedProvider = 'ollama-fallback';
          event.sender.send('ai-provider-note', {
            message: 'OpenRouter failed. Using local model.',
          });
          return { response: await requestLocalOllamaText(settings, payload, baseUrl) };
        })).response;
      } else if (canUseGemini) {
        usedProvider = 'gemini-fallback';
        event.sender.send('ai-provider-note', {
          message: 'Groq is unavailable. Using Gemini backup.',
        });
        response = await requestGemini(settings, payload).catch(async () => {
          usedProvider = 'ollama-fallback';
          event.sender.send('ai-provider-note', {
            message: 'Gemini backup failed. Using local model.',
          });
          return requestLocalOllamaText(settings, payload, baseUrl);
        });
      } else {
        usedProvider = 'ollama-fallback';
        event.sender.send('ai-provider-note', {
          message: 'Groq is unavailable and no Gemini key is saved. Using local model.',
        });
        response = await requestLocalOllamaText(settings, payload, baseUrl);
      }
    }

    if (!response.ok && usedProvider === 'openrouter-fallback') {
      recordProviderFailure('openrouter-fallback', response.status === 429 ? 120000 : 45000);
      if (canUseGemini) {
        usedProvider = 'gemini-fallback';
        event.sender.send('ai-provider-note', {
          message: 'OpenRouter is unavailable. Using Gemini backup.',
        });
        response = await requestGemini(settings, payload).catch(async () => {
          usedProvider = 'ollama-fallback';
          event.sender.send('ai-provider-note', {
            message: 'Gemini backup failed. Using local model.',
          });
          return requestLocalOllamaText(settings, payload, baseUrl);
        });
      } else {
        usedProvider = 'ollama-fallback';
        event.sender.send('ai-provider-note', {
          message: 'OpenRouter is unavailable. Using local model.',
        });
        response = await requestLocalOllamaText(settings, payload, baseUrl);
      }
    }

    if (!response.ok && usedProvider === 'gemini-fallback') {
      recordProviderFailure('gemini-fallback', response.status === 429 ? 120000 : 45000);
      usedProvider = 'ollama-fallback';
      event.sender.send('ai-provider-note', {
        message: 'Gemini backup is unavailable. Using local model.',
      });
      response = await requestLocalOllamaText(settings, payload, baseUrl);
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      const message = typeof error.error === 'string'
        ? error.error
        : error.error?.message;
      throw new Error(
        message
        || `${providerLabel(usedProvider)} API error ${response.status}`,
      );
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let pending = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      pending += decoder.decode(value, { stream: true });
      const lines = pending.split('\n');
      pending = lines.pop() || '';

      for (const line of lines) {
        const rawLine = usedProvider === 'groq' || usedProvider === 'openrouter-fallback' || usedProvider === 'gemini-fallback'
          ? line.replace(/^data:\s*/, '')
          : line;
        if (!rawLine.trim() || rawLine.trim() === '[DONE]') continue;
        try {
          const data = JSON.parse(rawLine);
          if (data.error) {
            throw new Error(data.error.message || String(data.error));
          }
          const text = usedProvider === 'groq' || usedProvider === 'openrouter-fallback'
            ? data.choices?.[0]?.delta?.content
            : usedProvider === 'gemini-fallback'
            ? extractGeminiText(data)
            : data.message?.content;
          if (text) {
            if (!firstTokenRecorded) {
              firstTokenRecorded = true;
              recordProviderSuccess(usedProvider, Date.now() - requestStartedAt);
              event.sender.send('ai-stage', {
                requestId,
                stage: 'STREAMING',
                provider: providerLabel(usedProvider),
              });
            }
            event.sender.send('ai-stream', {
              requestId,
              text,
            });
          }
        } catch (error) {
          if (error instanceof SyntaxError) continue;
          throw error;
        }
      }
    }

    event.sender.send('ai-done', { requestId });
    return { ok: true };
  } catch (error) {
    if (error.name === 'AbortError') return { ok: false, canceled: true };
    recordProviderFailure('request');
    event.sender.send('ai-error', {
      requestId,
      message: error.message,
    });
    return { ok: false };
  } finally {
    if (activeAIRequests.get(requestId) === controller) {
      activeAIRequests.delete(requestId);
    }
  }
});

function recordProviderSuccess(provider, firstTokenMs) {
  const current = providerPerformance.get(provider) || {
    successes: 0,
    failures: 0,
    averageFirstTokenMs: firstTokenMs,
    cooldownUntil: 0,
  };
  current.successes += 1;
  current.averageFirstTokenMs = Math.round(
    current.averageFirstTokenMs * 0.7 + firstTokenMs * 0.3,
  );
  current.cooldownUntil = firstTokenMs > 6000 ? Date.now() + 30000 : 0;
  providerPerformance.set(provider, current);
}

function recordProviderFailure(provider, cooldownMs = 30000) {
  const current = providerPerformance.get(provider) || {
    successes: 0,
    failures: 0,
    averageFirstTokenMs: Number.MAX_SAFE_INTEGER,
    cooldownUntil: 0,
  };
  current.failures += 1;
  current.cooldownUntil = Date.now() + cooldownMs;
  providerPerformance.set(provider, current);
}

function chooseFastestHealthyBackup(canUseOpenRouter, canUseGemini) {
  const candidates = [];
  if (canUseOpenRouter) candidates.push('openrouter-fallback');
  if (canUseGemini) candidates.push('gemini-fallback');
  const now = Date.now();
  const healthy = candidates.filter((provider) => {
    return (providerPerformance.get(provider)?.cooldownUntil || 0) <= now;
  });
  const pool = healthy.length ? healthy : candidates;
  pool.sort((left, right) => {
    const leftMs = providerPerformance.get(left)?.averageFirstTokenMs
      ?? (left === 'openrouter-fallback' ? 900 : 1100);
    const rightMs = providerPerformance.get(right)?.averageFirstTokenMs
      ?? (right === 'openrouter-fallback' ? 900 : 1100);
    return leftMs - rightMs;
  });
  return pool[0] === 'gemini-fallback' ? 'gemini' : pool.length ? 'openrouter' : '';
}

async function requestGroq(settings, payload) {
  return fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.groqApiKey}`,
    },
    body: JSON.stringify({
      model: settings.groqModel || 'llama-3.3-70b-versatile',
      stream: true,
      temperature: 0.2,
      top_p: 0.8,
      max_tokens: 420,
      messages: [
        { role: 'system', content: payload.system },
        ...payload.messages,
      ],
    }),
    signal: payload.signal,
  });
}

async function requestGroqWithBackupRace(settings, payload, event, canUseOpenRouter, canUseGemini) {
  const groqPromise = requestGroq(settings, payload);
  if (!canUseOpenRouter && !canUseGemini) {
    return { usedProvider: 'groq', response: await groqPromise };
  }

  const groqQuick = await Promise.race([
    groqPromise
      .then((response) => ({ type: 'groq', response }))
      .catch((error) => ({ type: 'groq-error', error })),
    sleep(700).then(() => ({ type: 'timeout' })),
  ]);

  if (groqQuick.type === 'groq') {
    return { usedProvider: 'groq', response: groqQuick.response };
  }
  if (groqQuick.type === 'groq-error') {
    throw groqQuick.error;
  }

  event.sender.send('ai-provider-note', {
    message: `Groq is slow right now. Racing ${canUseOpenRouter ? 'OpenRouter' : 'Gemini'} backup for speed.`,
  });
  const backupPromise = canUseOpenRouter
    ? requestOpenRouterWithRotation(settings, payload, event)
        .then((result) => ({ usedProvider: 'openrouter-fallback', response: result.response }))
        .catch((error) => ({ usedProvider: 'openrouter-error', error }))
    : requestGemini(settings, payload)
        .then((response) => ({ usedProvider: 'gemini-fallback', response }))
        .catch((error) => ({ usedProvider: 'gemini-error', error }));
  const winner = await Promise.race([
    groqPromise
      .then((response) => ({ usedProvider: 'groq', response }))
      .catch((error) => ({ usedProvider: 'groq-error', error })),
    backupPromise,
  ]);
  if (winner.usedProvider === 'gemini-error' || winner.usedProvider === 'openrouter-error') {
    const groqAfterGeminiFailure = await Promise.race([
      groqPromise
        .then((response) => ({ usedProvider: 'groq', response }))
        .catch((error) => ({ usedProvider: 'groq-error', error })),
      sleep(2500).then(() => ({ usedProvider: 'timeout' })),
    ]);
    if (groqAfterGeminiFailure.response) return groqAfterGeminiFailure;
    throw winner.error;
  }
  if (winner.error) throw winner.error;
  if (winner.usedProvider === 'gemini-fallback' && !winner.response.ok) {
    const groqAfterBadGemini = await Promise.race([
      groqPromise
        .then((response) => ({ usedProvider: 'groq', response }))
        .catch((error) => ({ usedProvider: 'groq-error', error })),
      sleep(1500).then(() => ({ usedProvider: 'timeout' })),
    ]);
    if (groqAfterBadGemini.response?.ok) return groqAfterBadGemini;
  }
  return winner;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function requestLocalOllamaText(settings, payload, baseUrl) {
  const model = getTextModel(settings);
  await ensureLocalOllamaAvailable(settings, baseUrl, model);
  try {
    return await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        stream: true,
        keep_alive: '30m',
        options: {
          temperature: 0.15,
          top_p: 0.8,
          repeat_penalty: 1.08,
          num_predict: 420,
          num_ctx: 3072,
        },
        messages: [
          { role: 'system', content: payload.system },
          ...payload.messages,
        ],
      }),
      signal: payload.signal,
    });
  } catch (error) {
    throw new Error(`Local Ollama request failed: ${error.message}`);
  }
}

async function requestOpenRouterWithRotation(settings, payload, event) {
  const now = Date.now();
  const models = getOpenRouterModels(settings)
    .filter((model) => (openRouterModelCooldowns.get(model) || 0) <= now)
    .sort((left, right) => {
      const leftMs = providerPerformance.get(`openrouter:${left}`)?.averageFirstTokenMs
        ?? Number.MAX_SAFE_INTEGER;
      const rightMs = providerPerformance.get(`openrouter:${right}`)?.averageFirstTokenMs
        ?? Number.MAX_SAFE_INTEGER;
      return leftMs - rightMs;
    });
  let lastError = null;
  let attempts = 0;
  for (const model of models) {
    attempts += 1;
    const startedAt = Date.now();
    try {
      const response = await requestOpenRouter(settings, payload, model);
      if (response.ok) {
        recordProviderSuccess(`openrouter:${model}`, Date.now() - startedAt);
        if (attempts > 1) {
          event.sender.send('ai-provider-note', {
            message: `OpenRouter using backup model: ${model}`,
          });
        }
        return { response, model };
      }
      const error = await response.clone().json().catch(() => ({}));
      const message = typeof error.error === 'string'
        ? error.error
        : error.error?.message || `OpenRouter ${response.status}`;
      lastError = new Error(`${model}: ${message}`);
      const shouldContinue = shouldTryNextOpenRouterModel(response.status, message);
      recordProviderFailure(`openrouter:${model}`, response.status === 429 ? 120000 : 45000);
      openRouterModelCooldowns.set(
        model,
        Date.now() + (response.status === 429 ? 120000 : 45000),
      );
      if (!shouldContinue) break;
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      lastError = new Error(`${model}: ${error.message}`);
      recordProviderFailure(`openrouter:${model}`, 45000);
      openRouterModelCooldowns.set(model, Date.now() + 45000);
    }
    if (attempts >= Math.min(models.length, 12)) break;
  }
  throw lastError || new Error('OpenRouter has no usable models configured.');
}

function shouldTryNextOpenRouterModel(status, message) {
  return status === 400
    || status === 404
    || status === 408
    || status === 409
    || status === 429
    || status >= 500
    || /rate|limit|unavailable|not found|no endpoints|timeout|overloaded/i.test(String(message));
}

async function requestOpenRouter(settings, payload, model) {
  try {
    return await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.openRouterApiKey}`,
        'HTTP-Referer': 'https://localhost/interview-practice-hud',
        'X-Title': 'Interview Practice HUD',
      },
      body: JSON.stringify({
        model,
        stream: true,
        temperature: 0.2,
        top_p: 0.8,
        max_tokens: 420,
        messages: [
          { role: 'system', content: payload.system },
          ...payload.messages,
        ],
      }),
      signal: payload.signal,
    });
  } catch (error) {
    throw new Error(`OpenRouter request failed: ${error.message}`);
  }
}

async function requestGemini(settings, payload) {
  const model = settings.geminiModel || 'gemini-2.5-flash';
  try {
    return await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': settings.geminiApiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: payload.system }],
          },
          contents: messagesToGeminiContents(payload.messages),
          generationConfig: {
            temperature: 0.2,
            topP: 0.8,
            maxOutputTokens: 420,
          },
        }),
        signal: payload.signal,
      },
    );
  } catch (error) {
    throw new Error(`Gemini request failed: ${error.message}`);
  }
}

function messagesToGeminiContents(messages) {
  return messages.map((message) => ({
    role: message.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: message.content || '' }],
  }));
}

function extractGeminiText(data) {
  return data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || '')
    .join('') || '';
}

function providerLabel(provider) {
  if (provider === 'groq') return 'Groq';
  if (provider === 'openrouter-fallback') return 'OpenRouter';
  if (provider === 'gemini-fallback') return 'Gemini';
  return 'Ollama';
}

// Capture is for reviewing practice material the user is authorized to use.
ipcMain.handle('capture-screen', async () => {
  try {
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: 1920, height: 1080 },
    });
    return sources[0]?.thumbnail.toDataURL() || null;
  } catch (error) {
    console.error('Screen capture error:', error);
    return null;
  }
});

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  closeApp: () => ipcRenderer.send('close-app'),
  minimizeApp: () => ipcRenderer.send('minimize-app'),

  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  clearPrivateData: () => ipcRenderer.invoke('clear-private-data'),
  selectResume: () => ipcRenderer.invoke('select-resume'),
  selectInterviewNotes: () => ipcRenderer.invoke('select-interview-notes'),
  checkSTT: () => ipcRenderer.invoke('check-stt'),
  transcribeAudio: (payload) => ipcRenderer.invoke('transcribe-audio', payload),
  embedTexts: (payload) => ipcRenderer.invoke('embed-texts', payload),
  checkAI: () => ipcRenderer.invoke('check-ai'),
  warmAI: () => ipcRenderer.invoke('warm-ai'),
  requestAI: (payload) => ipcRenderer.invoke('request-ai', payload),
  cancelAI: (requestId) => ipcRenderer.invoke('cancel-ai', requestId),
  onAIStream: (callback) => ipcRenderer.on('ai-stream', (_, data) => callback(data)),
  onAIDone: (callback) => ipcRenderer.on('ai-done', (_, data) => callback(data)),
  onAIError: (callback) => ipcRenderer.on('ai-error', (_, data) => callback(data)),
  onAIProviderNote: (callback) => ipcRenderer.on('ai-provider-note', (_, data) => callback(data)),
  onAIStage: (callback) => ipcRenderer.on('ai-stage', (_, data) => callback(data)),

  captureScreen: () => ipcRenderer.invoke('capture-screen'),
  onTriggerAnalyze: (callback) => {
    ipcRenderer.on('trigger-screen-analyze', callback);
  },
  onTriggerMicToggle: (callback) => {
    ipcRenderer.on('trigger-mic-toggle', callback);
  },
  onTriggerSpeechSend: (callback) => {
    ipcRenderer.on('trigger-speech-send', callback);
  },
  onSTTStatus: (callback) => {
    ipcRenderer.on('stt-status', (_, data) => callback(data));
  },
});

const path = require('path');
const { app } = require('electron');

async function run() {
  const { pipeline } = await import('@huggingface/transformers');
  const modelRoot = path.join(
    app.getPath('appData'),
    'InterviewPracticeHUD',
  );
  const speechOptions = {
    cache_dir: path.join(modelRoot, 'whisper-models'),
    local_files_only: true,
    dtype: 'q8',
  };
  const semanticOptions = {
    cache_dir: path.join(modelRoot, 'semantic-models'),
    local_files_only: true,
    dtype: 'q8',
  };

  const transcriber = await pipeline(
    'automatic-speech-recognition',
    'Xenova/whisper-tiny',
    speechOptions,
  );
  if (!transcriber?.processor?.feature_extractor) {
    throw new Error('Whisper feature extractor is unavailable.');
  }

  const audio = new Float32Array(16000);
  await transcriber(audio, {
    language: 'english',
    task: 'transcribe',
    chunk_length_s: 20,
    stride_length_s: 3,
  });

  const embedder = await pipeline(
    'feature-extraction',
    'Xenova/all-MiniLM-L6-v2',
    semanticOptions,
  );
  const output = await embedder(
    ['introduce yourself', 'tell me about yourself'],
    { pooling: 'mean', normalize: true },
  );
  if (output.dims[0] !== 2 || output.dims[1] !== 384) {
    throw new Error(`Unexpected semantic output dimensions: ${output.dims.join('x')}`);
  }

  await transcriber(audio, {
    language: 'english',
    task: 'transcribe',
    chunk_length_s: 20,
    stride_length_s: 3,
  });

  console.log('Local speech and semantic pipeline test passed.');
}

app.whenReady()
  .then(run)
  .then(() => app.quit())
  .catch((error) => {
    console.error(error?.stack || error);
    app.exit(1);
  });

import { NextRequest, NextResponse } from 'next/server';
import { execFile } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

const execFileAsync = promisify(execFile);
const DEFAULT_TTS_TIMEOUT_MS = 300000;

interface TTSRequestBody {
  text: string;
  voice?: string;
  speed?: number;
}

interface ResolvedModelPaths {
  modelPath: string;
  voicesPath: string;
}

interface ExecResult {
  stdout: string;
  stderr: string;
}

async function commandExists(commandName: string): Promise<boolean> {
  try {
    await execFileAsync('sh', ['-lc', `command -v ${commandName}`]);
    return true;
  } catch {
    return false;
  }
}

async function resolveModelPaths(): Promise<ResolvedModelPaths | null> {
  const cwd = process.cwd();
  const candidateDirs = [
    path.join(cwd, 'models'),
    '/app/models',
    '/home/site/wwwroot/models',
  ];

  for (const dir of candidateDirs) {
    const modelPath = path.join(dir, 'kokoro-v1.0.onnx');
    const voicesPath = path.join(dir, 'voices-v1.0.bin');

    try {
      await fs.access(modelPath);
      await fs.access(voicesPath);
      return { modelPath, voicesPath };
    } catch {
      // Try next candidate path.
    }
  }

  return null;
}

async function resolveKokoroScriptPath(): Promise<string> {
  const scriptPath = path.join(process.cwd(), 'scripts', 'kokoro-tts.py');
  await fs.access(scriptPath);
  return scriptPath;
}

/**
 * Get the Python executable path from virtual environment or system
 * On local dev: uses .venv
 * On Render: uses global python (pip installs packages globally)
 */
async function getPythonExecutable(): Promise<string> {
  const venvPath = path.join(process.cwd(), '.venv');
  const isWindows = process.platform === 'win32';
  
  const venvPython = isWindows 
    ? path.join(venvPath, 'Scripts', 'python.exe')
    : path.join(venvPath, 'bin', 'python');
  
  // Check if venv Python exists
  try {
    await fs.access(venvPython);
    return venvPython;
  } catch {
    // Fallback to system Python
    if (isWindows) {
      return 'python.exe';
    }

    // Azure/Linux containers sometimes expose python3 but not python.
    if (await commandExists('python')) {
      return 'python';
    }
    if (await commandExists('python3')) {
      return 'python3';
    }

    // Keep a final default for error reporting path.
    return 'python';
  }
}

/**
 * Sanitize text for TTS by removing markdown formatting, emojis,
 * and other characters that cannot be properly spoken.
 */
function sanitizeTextForTTS(text: string): string {
  let sanitized = text;

  // Remove markdown bold/italic markers
  sanitized = sanitized.replace(/\*\*\*(.*?)\*\*\*/g, '$1');
  sanitized = sanitized.replace(/\*\*(.*?)\*\*/g, '$1');
  sanitized = sanitized.replace(/\*(.*?)\*/g, '$1');
  sanitized = sanitized.replace(/__(.*?)__/g, '$1');
  sanitized = sanitized.replace(/_(.*?)_/g, '$1');

  // Remove markdown headers
  sanitized = sanitized.replace(/^#{1,6}\s+/gm, '');

  // Remove markdown links
  sanitized = sanitized.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  // Remove code blocks
  sanitized = sanitized.replace(/```[\s\S]*?```/g, '');
  sanitized = sanitized.replace(/`([^`]+)`/g, '$1');

  // Remove emojis
  sanitized = sanitized.replace(
    /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{200D}\u{20E3}]/gu,
    ''
  );

  // Remove horizontal rules
  sanitized = sanitized.replace(/^[-*_]{3,}\s*$/gm, '');

  // Remove blockquote markers
  sanitized = sanitized.replace(/^>\s+/gm, '');

  // Remove list markers
  sanitized = sanitized.replace(/^[\s]*[-*+]\s+/gm, '');
  sanitized = sanitized.replace(/^[\s]*\d+\.\s+/gm, '');

  // Clean up whitespace
  sanitized = sanitized.replace(/\n{3,}/g, '\n\n');
  sanitized = sanitized.trim();

  return sanitized;
}

/**
 * POST /api/tts
 * Text-to-speech endpoint using Kokoro model.
 * Requires: pip install kokoro-tts in .venv
 */
export async function POST(request: NextRequest) {
  const tempDir = os.tmpdir();
  const tempFile = path.join(tempDir, `tts-${Date.now()}-${Math.random().toString(36).slice(2)}.wav`);
  let inputFile = '';

  try {
    const body: TTSRequestBody = await request.json();

    if (!body.text || typeof body.text !== 'string') {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      );
    }

    const rawText = body.text.trim();
    if (rawText.length === 0) {
      return NextResponse.json(
        { error: 'Text cannot be empty' },
        { status: 400 }
      );
    }

    const sanitizedText = sanitizeTextForTTS(rawText);
    const truncatedText = sanitizedText.length > 500 
      ? sanitizedText.substring(0, 500) 
      : sanitizedText;

    // Get Python executable from venv or system
    const pythonExe = await getPythonExecutable();
    const resolvedPaths = await resolveModelPaths();
    const kokoroScriptPath = await resolveKokoroScriptPath();

    if (!resolvedPaths) {
      return NextResponse.json({
        audioAvailable: false,
        text: truncatedText,
        message: 'Kokoro model files not found in expected locations',
        error: 'Missing kokoro-v1.0.onnx or voices-v1.0.bin in ./models, /app/models, or /home/site/wwwroot/models',
      });
    }

    const { modelPath, voicesPath } = resolvedPaths;
    
    try {
      // Create temporary files for input text and output audio
      inputFile = path.join(tempDir, `tts-input-${Date.now()}-${Math.random().toString(36).slice(2)}.txt`);
      
      // Write text to input file
      await fs.writeFile(inputFile, truncatedText, 'utf8');

      console.log('[TTS API] Using Python:', pythonExe);
      console.log('[TTS API] Generating audio with Kokoro...');
      
      const { stdout, stderr } = await execFileAsync(
        pythonExe,
        [kokoroScriptPath, inputFile, tempFile, modelPath, voicesPath, 'af_nova'],
        {
          timeout: DEFAULT_TTS_TIMEOUT_MS,
          env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
        }
      ) as ExecResult;
      
      if (stderr && !stderr.includes('UserWarning')) {
        console.warn('[TTS API] Python stderr:', stderr);
      }
      
      if (!stdout.includes('SUCCESS')) {
        throw new Error('Python script did not complete successfully');
      }
      
      // Check if output file was created
      try {
        await fs.access(tempFile);
      } catch {
        throw new Error(`Audio file not created at ${tempFile}`);
      }
      
      const audioBuffer = await fs.readFile(tempFile);
      await fs.unlink(tempFile).catch(() => {});
      await fs.unlink(inputFile).catch(() => {});

      return NextResponse.json({
        audioAvailable: true,
        audio: audioBuffer.toString('base64'),
        format: 'wav',
        text: truncatedText,
      });
    } catch (kokError: unknown) {
      console.error('[TTS API] Kokoro error:', kokError);
      await fs.unlink(tempFile).catch(() => {});
      if (inputFile) {
        await fs.unlink(inputFile).catch(() => {});
      }

      const err = kokError as { message?: string; stderr?: string; stdout?: string };
      const details = [
        err?.message || String(kokError),
        err?.stderr ? `stderr: ${err.stderr}` : '',
        err?.stdout ? `stdout: ${err.stdout}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
      
      return NextResponse.json({
        audioAvailable: false,
        text: truncatedText,
        message: 'Kokoro TTS generation failed. Ensure model files are downloaded to ./models/',
        error: details,
      });
    }
  } catch (error) {
    console.error('[TTS API] Error:', error);
    await fs.unlink(tempFile).catch(() => {});
    if (inputFile) {
      await fs.unlink(inputFile).catch(() => {});
    }
    
    return NextResponse.json(
      { error: 'TTS failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

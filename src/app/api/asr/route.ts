import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

const execAsync = promisify(exec);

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
    return isWindows ? 'python.exe' : 'python';
  }
}

/**
 * POST /api/asr
 * Speech-to-text endpoint using Faster Whisper model.
 * Accepts audio file via FormData and returns transcription.
 * Requires: pip install faster-whisper in .venv
 */
export async function POST(request: NextRequest) {
  const tempDir = os.tmpdir();
  let audioPath = '';
  let outputPath = '';

  try {
    const formData = await request.formData();
    const audioFile = formData.get('audio') as File | null;

    if (!audioFile) {
      return NextResponse.json(
        { error: 'Audio file is required' },
        { status: 400 }
      );
    }

    // Save uploaded file to temp location with unique name
    const buffer = await audioFile.arrayBuffer();
    audioPath = path.join(tempDir, `audio-${Date.now()}-${Math.random().toString(36).slice(2)}.wav`);
    await fs.writeFile(audioPath, Buffer.from(buffer));

    // Run Faster Whisper via Python from venv or system
    outputPath = path.join(tempDir, `transcript-${Date.now()}-${Math.random().toString(36).slice(2)}.txt`);
    
    const pythonExe = await getPythonExecutable();
    
    // Escape paths for Windows
    const escapedAudioPath = audioPath.replace(/\\/g, '\\\\');
    const escapedOutputPath = outputPath.replace(/\\/g, '\\\\');
    const pythonCode = `from faster_whisper import WhisperModel; model = WhisperModel('base', device='auto'); segments, _ = model.transcribe('${escapedAudioPath}'); open('${escapedOutputPath}', 'w').write(' '.join([s.text for s in segments]))`;

    try {
      const command = `"${pythonExe}" -c "${pythonCode}"`;
      console.log('[ASR API] Using Python:', pythonExe);
      
      await execAsync(command, { timeout: 60000, shell: true });
      const transcribedText = await fs.readFile(outputPath, 'utf-8');
      return NextResponse.json({ text: transcribedText.trim() });
    } catch (whisperError) {
      console.error('[ASR API] Whisper error:', whisperError);
      return NextResponse.json(
        { 
          error: 'Transcription failed',
          message: 'Ensure faster-whisper is installed: pip install faster-whisper',
          details: whisperError instanceof Error ? whisperError.message : String(whisperError),
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('[ASR API] Error:', error);
    return NextResponse.json(
      { error: 'Failed to process audio', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  } finally {
    // Cleanup temp files
    try {
      if (audioPath) await fs.unlink(audioPath).catch(() => {});
      if (outputPath) await fs.unlink(outputPath).catch(() => {});
    } catch {}
  }
}

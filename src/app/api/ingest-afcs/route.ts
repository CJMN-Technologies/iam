import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const actorUsername = (formData.get('actor') as string) || 'Super Administrator';

    // Support both multiple 'files' and single 'file'
    const files = (formData.getAll('files') as File[]).filter(f => f && f.name);
    const singleFile = formData.get('file') as File | null;
    if (singleFile && singleFile.name && !files.some(f => f.name === singleFile.name)) {
      files.push(singleFile);
    }

    if (files.length === 0) {
      return NextResponse.json({ success: false, error: 'No files provided in request.' }, { status: 400 });
    }

    const afcsRegex = /afcs[-_ ]*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[^0-9]*(20\d{2})/i;

    const invalidFiles: string[] = [];
    const validFilePaths: string[] = [];
    const processedFilenames: string[] = [];

    // Resolve internal-data-extractor directory path
    const scraperDir = path.resolve(process.cwd(), '../Scraper/internal-data-extractor');
    const targetDir = path.join(scraperDir, 'data/new_raw/Internal');
    await fs.mkdir(targetDir, { recursive: true });

    for (const file of files) {
      if (!afcsRegex.test(file.name)) {
        invalidFiles.push(file.name);
        continue;
      }

      const targetFilePath = path.join(targetDir, file.name);
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      await fs.writeFile(targetFilePath, buffer);
      validFilePaths.push(targetFilePath);
      processedFilenames.push(file.name);
    }

    if (validFilePaths.length === 0) {
      return NextResponse.json({
        success: false,
        error: `None of the uploaded files matched the required AFCS pattern (e.g. '1. AFCS-Jan2026.xlsx' or 'AFCS-Feb2026.xlsx'). Invalid: ${invalidFiles.join(', ')}`
      }, { status: 400 });
    }

    // Execute internal Python script with all valid file paths
    const scriptPath = path.join(scraperDir, 'ingest_raw_internal.py');

    try {
      const { stdout, stderr } = await execFileAsync('python', [scriptPath, ...validFilePaths], {
        cwd: scraperDir,
        env: {
          ...process.env,
          PYTHONUNBUFFERED: '1'
        },
        timeout: 180000 // 3-minute timeout for multi-file batch processing
      });

      return NextResponse.json({
        success: true,
        processedCount: validFilePaths.length,
        files: processedFilenames,
        invalidFiles: invalidFiles.length > 0 ? invalidFiles : undefined,
        message: `Successfully processed ${validFilePaths.length} AFCS file(s) into Supabase (Main & Backup Tables) via Internal Extractor.`,
        stdout,
        stderr
      });
    } catch (execError: any) {
      console.error('Python Extractor Execution Error:', execError);
      return NextResponse.json({
        success: false,
        error: execError.stderr || execError.stdout || execError.message || 'Python batch execution failed.',
        files: processedFilenames
      }, { status: 500 });
    }
  } catch (error: any) {
    console.error('AFCS Ingestion Route Error:', error);
    return NextResponse.json({
      success: false,
      error: error.message || 'Unexpected server error during AFCS batch ingestion.'
    }, { status: 500 });
  }
}

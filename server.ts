import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface ReportCommentRequestBody {
  studentName?: string;
  className?: string;
  levelGroup?: string;
  combination?: string;
  term?: string;
  average?: number;
  grade?: string;
  rank?: number;
  classSize?: number;
  attendanceRate?: number;
  subjectSummary?: { name: string; score: number | null; grade: string }[];
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/report-comment', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets to generate AI report comments.',
      });
      return;
    }

    const body = (req.body || {}) as ReportCommentRequestBody;
    const studentName = String(body.studentName || '').trim();
    if (!studentName) {
      res.status(400).json({ error: 'Student name is required to generate report comments.' });
      return;
    }

    const subjectsText = Array.isArray(body.subjectSummary) && body.subjectSummary.length > 0
      ? body.subjectSummary
          .map((s) => `${s.name}: ${s.score !== null && s.score !== undefined ? `${s.score}% (${s.grade})` : 'Pending'}`)
          .join('; ')
      : 'No numerical marks entered yet';

    const prompt = [
      'You are writing official end-of-term school report card remarks for a Ugandan Primary / Secondary school (UNEB / NCDC context).',
      'Return concise, constructive, culturally authentic academic remarks based strictly on the learner metrics below.',
      `Student: ${studentName}`,
      `Class & Level: ${body.className || 'N/A'} (${body.levelGroup || 'Primary'})`,
      body.combination ? `A-Level Combination: ${body.combination}` : '',
      `Term: ${body.term || 'Current Term'}`,
      `Overall Average: ${typeof body.average === 'number' ? `${body.average}%` : 'N/A'} (Overall Grade: ${body.grade || 'N/A'})`,
      body.rank && body.classSize ? `Class Position: ${body.rank} out of ${body.classSize}` : '',
      typeof body.attendanceRate === 'number' ? `Attendance Rate: ${body.attendanceRate}%` : '',
      `Subject Performance: ${subjectsText}`,
      '',
      'Requirements:',
      '- classTeacherComment: 1 to 2 warm, specific sentences noting strongest subject(s), areas needing steady revision, and conduct/attendance.',
      '- dosComment: 1 crisp sentence from the Director of Studies (DOS) commenting on academic promotion readiness, UNEB / NCDC standard, and next-term target.',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'MORD-School-Management-System' } },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              classTeacherComment: {
                type: Type.STRING,
                description: 'Concise Class Teacher academic remark (1-2 sentences).',
              },
              dosComment: {
                type: Type.STRING,
                description: 'Concise Director of Studies academic remark (1 sentence).',
              },
            },
            required: ['classTeacherComment', 'dosComment'],
          },
        },
      });

      const rawText = response.text;
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        classTeacherComment?: string;
        dosComment?: string;
      };

      if (!parsed.classTeacherComment || !parsed.dosComment) {
        res.status(502).json({ error: 'Gemini response did not include both comments. Please try again.' });
        return;
      }

      res.json({
        classTeacherComment: parsed.classTeacherComment.trim(),
        dosComment: parsed.dosComment.trim(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate AI report card comments.';
      res.status(502).json({ error: message });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`EduFlow server running at http://localhost:${PORT}`);
  });
}

startServer();

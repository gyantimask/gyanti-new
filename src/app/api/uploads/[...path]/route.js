// src/app/api/uploads/[...path]/route.js
// Serves files from public/uploads that were added after the server started.
// `next start` only serves public/ files that existed at startup, so newly
// uploaded photos would 404 until a restart. next.config.mjs rewrites
// /uploads/* here only when Next could not find the file itself.
import { readFile, stat } from 'fs/promises';
import path from 'path';
import { NextResponse } from 'next/server';

const UPLOAD_ROOT = path.join(process.cwd(), 'public', 'uploads');

const MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.bmp': 'image/bmp',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export async function GET(request, { params }) {
  const parts = (await params).path || [];
  const filePath = path.resolve(UPLOAD_ROOT, ...parts.map((p) => decodeURIComponent(p)));

  // Never allow escaping the uploads folder
  if (!filePath.startsWith(UPLOAD_ROOT + path.sep)) {
    return new NextResponse('Not found', { status: 404 });
  }

  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext];
  if (!type) return new NextResponse('Not found', { status: 404 });

  try {
    const info = await stat(filePath);
    if (!info.isFile()) return new NextResponse('Not found', { status: 404 });
    const data = await readFile(filePath);
    return new NextResponse(data, {
      headers: {
        'Content-Type': type,
        'Content-Length': String(info.size),
        'Cache-Control': 'private, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }
}

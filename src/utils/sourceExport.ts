import { rawSourceLoaders } from './rawGlobs';
import { buildZipArchive, ZipInputFile } from './zipBuilder';

const RAW_GLOBS_SOURCE = `export const rawSourceLoaders = import.meta.glob<string>(
  [
    '/index.html',
    '/package.json',
    '/tsconfig.json',
    '/vite.config.ts',
    '/metadata.json',
    '/src/**/*.ts',
    '/src/**/*.tsx',
    '/src/**/*.css',
  ],
  { query: '?raw', import: 'default' }
);
`;

export async function createEduflowSourceZipBlob(): Promise<{
  blob: Blob;
  fileCount: number;
}> {
  const entries = Object.entries(rawSourceLoaders)
    .filter(([path]) => !path.endsWith('.test.ts'))
    .sort(([a], [b]) => a.localeCompare(b));

  const files: ZipInputFile[] = await Promise.all(
    entries.map(async ([path, loader]) => ({
      path: path.replace(/^\/+/, ''),
      content: await loader(),
    }))
  );

  if (!files.some((f) => f.path === 'src/utils/rawGlobs.ts')) {
    files.push({ path: 'src/utils/rawGlobs.ts', content: RAW_GLOBS_SOURCE });
    files.sort((a, b) => a.path.localeCompare(b.path));
  }

  const bytes = buildZipArchive(files);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  return {
    blob: new Blob([buffer], { type: 'application/zip' }),
    fileCount: files.length,
  };
}

export async function downloadEduflowSourceZip(): Promise<number> {
  const { blob, fileCount } = await createEduflowSourceZipBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'eduflow-source.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return fileCount;
}

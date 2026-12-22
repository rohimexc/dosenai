import type { AIProviderItem, LecturerSettings, SheetsConfig, ToolDefinition } from '../types';
import { generateAcademicDocument } from './documentGenerator';

export interface GenerationResult {
  title: string;
  subtitle: string;
  html: string;
  source: 'api' | 'local';
  modelUsed: string;
}

export async function generateWithProgress(
  tool: ToolDefinition,
  values: Record<string, string>,
  settings: LecturerSettings,
  activeAi: AIProviderItem | null,
  sheetsConfig: SheetsConfig,
  onProgress: (stage: string) => void
): Promise<GenerationResult> {
  const modelLabel = activeAi ? `${activeAi.name} (${activeAi.model})` : 'Engine Lokal Dosen AI';

  onProgress(`Menghubungkan ke ${activeAi ? activeAi.name : 'mesin akademik'}...`);
  await new Promise((r) => setTimeout(r, 180));

  // If Apps Script proxy URL + active AI API key are configured, attempt live generation
  if (sheetsConfig.webAppUrl.trim() && activeAi && activeAi.apiKey.trim()) {
    try {
      onProgress(`Menyusun ${tool.shortName} via ${activeAi.model}...`);
      const promptLines = tool.fields
        .map((f) => {
          const val = (values[f.id] || '').trim();
          return val ? `${f.label}: ${val}` : null;
        })
        .filter(Boolean)
        .join('\n');

      const prompt = [
        `Susun dokumen akademik lengkap dalam format HTML bersih (gunakan h1, h2, h3, p, ul, ol, table tanpa tag html/head/body/markdown fence).`,
        `Jenis dokumen: ${tool.name}`,
        `Institusi: ${settings.universitas}, ${settings.fakultas}, ${settings.programStudi}`,
        `Dosen: ${settings.namaDosen} (NIDN: ${settings.nidn})`,
        `Gunakan Bahasa Indonesia formal akademik, tanpa tanda pisah panjang (em dash).`,
        `Detail input:\n${promptLines}`,
      ].join('\n\n');

      const res = await fetch(sheetsConfig.webAppUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'generateAI',
          providerId: activeAi.id,
          prompt,
        }),
      });

      const data = await res.json();
      if (data && data.ok && typeof data.html === 'string' && data.html.trim().length > 40) {
        onProgress('Memformat tabel & merapikan dokumen...');
        await new Promise((r) => setTimeout(r, 160));
        const fallbackMeta = generateAcademicDocument(tool, values, settings);
        const cleanHtml = data.html
          .replace(/^```html\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```$/i, '')
          .trim();
        return {
          title: fallbackMeta.title,
          subtitle: fallbackMeta.subtitle,
          html: cleanHtml,
          source: 'api',
          modelUsed: modelLabel,
        };
      }
    } catch {
      // Fallback gracefully to local structured generator
    }
  }

  onProgress('Memetakan struktur CPL, CPMK & indikator...');
  await new Promise((r) => setTimeout(r, 200));

  onProgress('Menyusun tabel evaluasi & merapikan format...');
  await new Promise((r) => setTimeout(r, 180));

  const local = generateAcademicDocument(tool, values, settings);
  return {
    title: local.title,
    subtitle: local.subtitle,
    html: local.html,
    source: 'local',
    modelUsed: modelLabel,
  };
}

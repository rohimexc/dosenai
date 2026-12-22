export function downloadAsWordDoc(title: string, htmlContent: string): void {
  const safeFile = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/(^-|-$)/g, '') || 'dokumen-dosen-ai';

  const wordHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page WordSection1 {
      size: 21.0cm 29.7cm;
      margin: 1.5cm 1.4cm 1.5cm 1.4cm;
      mso-header-margin: 1.0cm;
      mso-footer-margin: 1.0cm;
      mso-paper-source: 0;
    }
    div.WordSection1 {
      page: WordSection1;
    }
    body {
      font-family: 'Segoe UI', 'Calibri', 'Arial', sans-serif;
      color: #142B50;
      font-size: 9.5pt;
      line-height: 1.35;
      margin: 0;
      padding: 0;
    }
    h1 {
      font-size: 13pt;
      font-weight: bold;
      color: #142B50;
      text-align: center;
      margin: 0 0 10pt 0;
      mso-margin-top-alt: 0pt;
      mso-margin-bottom-alt: 10pt;
      padding-bottom: 5pt;
      border-bottom: 1.5pt solid #142B50;
    }
    h2 {
      font-size: 10.5pt;
      font-weight: bold;
      color: #142B50;
      margin: 12pt 0 5pt 0;
      mso-margin-top-alt: 12pt;
      mso-margin-bottom-alt: 5pt;
      padding-bottom: 2pt;
      border-bottom: 0.75pt solid #C6D9EC;
      page-break-after: avoid;
    }
    h3 {
      font-size: 9.5pt;
      font-weight: bold;
      color: #142B50;
      margin: 8pt 0 3pt 0;
      page-break-after: avoid;
    }
    p {
      margin: 0 0 4pt 0;
      mso-margin-top-alt: 0pt;
      mso-margin-bottom-alt: 4pt;
      line-height: 1.35;
    }
    ul, ol {
      margin: 2pt 0 6pt 18pt;
      padding: 0;
    }
    li {
      margin: 0 0 2pt 0;
      mso-margin-top-alt: 0pt;
      mso-margin-bottom-alt: 2pt;
      line-height: 1.3;
      font-size: 9pt;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 4pt 0 10pt 0;
      font-size: 8.5pt;
      mso-table-lspace: 0pt;
      mso-table-rspace: 0pt;
      mso-padding-alt: 3pt 5pt 3pt 5pt;
    }
    thead {
      display: table-header-group;
    }
    tr {
      page-break-inside: avoid;
    }
    th {
      background-color: #F0F7FC;
      color: #142B50;
      font-weight: bold;
      text-align: left;
      padding: 3.5pt 5pt;
      mso-padding-alt: 3.5pt 5pt 3.5pt 5pt;
      border: 0.5pt solid #B8CCE0;
      line-height: 1.25;
      vertical-align: middle;
    }
    td {
      padding: 3pt 5pt;
      mso-padding-alt: 3pt 5pt 3pt 5pt;
      border: 0.5pt solid #D0DFEC;
      line-height: 1.25;
      vertical-align: top;
    }
    td p, th p {
      margin: 0;
      mso-margin-top-alt: 0pt;
      mso-margin-bottom-alt: 0pt;
      line-height: 1.25;
    }
    tbody tr:nth-child(even) td {
      background-color: #F7FBFF;
    }
    code {
      font-family: 'Consolas', 'Courier New', monospace;
      font-size: 8.5pt;
    }
  </style>
</head>
<body>
  <div class="WordSection1">${htmlContent}</div>
</body>
</html>`;

  const blob = new Blob(['\ufeff', wordHtml], {
    type: 'application/msword',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeFile}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function printDocumentAsPdf(title: string, htmlContent: string): void {
  const existing = document.getElementById('dosenai-print-iframe');
  if (existing) existing.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'dosenai-print-iframe';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) return;

  doc.open();
  doc.write(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    @page { size: A4 portrait; margin: 15mm 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif;
      color: #142B50;
      background: #FFFFFF;
      line-height: 1.55;
      font-size: 10pt;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    h1 {
      font-size: 14pt;
      font-weight: 800;
      color: #142B50;
      text-align: center;
      margin: 0 0 12pt;
      padding-bottom: 6pt;
      border-bottom: 2px solid #142B50;
    }
    h2 {
      font-size: 11pt;
      font-weight: 700;
      color: #142B50;
      margin: 14pt 0 6pt;
      padding-bottom: 3pt;
      border-bottom: 1px solid #D0DFEC;
      page-break-after: avoid;
    }
    h3 { font-size: 10pt; font-weight: 700; margin: 10pt 0 4pt; page-break-after: avoid; }
    p { margin: 0 0 6pt; }
    ul, ol { margin: 4pt 0 8pt 16pt; padding: 0; }
    li { margin-bottom: 3pt; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 6pt 0 12pt;
      font-size: 8.5pt;
      page-break-inside: auto;
    }
    thead { display: table-header-group; }
    tr { page-break-inside: avoid; page-break-after: auto; }
    th {
      background-color: #F0F7FC !important;
      color: #142B50 !important;
      font-weight: 700;
      text-align: left;
      padding: 5pt 6pt;
      border: 1px solid #B8CCE0;
    }
    td {
      padding: 4.5pt 6pt;
      border: 1px solid #D0DFEC;
      vertical-align: top;
    }
    tbody tr:nth-child(even) td {
      background-color: #F7FBFF !important;
    }
    code { font-family: Consolas, monospace; font-size: 8.5pt; }
    .doc-table-wrap { width: 100%; overflow: visible; }
  </style>
</head>
<body>${htmlContent}</body>
</html>`);
  doc.close();

  window.setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }, 250);
}

export async function copyRichText(htmlContent: string, plainElement?: HTMLElement | null): Promise<boolean> {
  try {
    const plain = plainElement?.innerText || htmlContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (navigator.clipboard && 'ClipboardItem' in window) {
      const htmlBlob = new Blob([htmlContent], { type: 'text/html' });
      const textBlob = new Blob([plain], { type: 'text/plain' });
      await navigator.clipboard.write([
        new window.ClipboardItem({
          'text/html': htmlBlob,
          'text/plain': textBlob,
        }),
      ]);
      return true;
    }
    await navigator.clipboard.writeText(plain);
    return true;
  } catch {
    return false;
  }
}

export function formatIndonesianDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

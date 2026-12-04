// Ours: the Attachments and Queued messages demos' files. Upstream fetches a profile photo, a
// receipt PDF and a design-notes PDF from its public folder; this site draws its own picture (the
// ChatMessage page's) and writes its one-page PDFs here, so the page needs no asset files.
export { SAMPLE_IMAGE } from '../chat-message/art.js';

const RECEIPT_LINES: [number, number, number, string][] = [
	// [x, y, font size, text]
	[40, 520, 18, 'Receipt #2581-4039-8265'],
	[40, 488, 11, 'Date            July 2, 2026'],
	[40, 470, 11, 'Payment         Card ending in 4242'],
	[40, 430, 11, 'Pro license (1 seat)                    $ 49.00'],
	[40, 412, 11, 'Priority support (1 yr)                 $ 19.00'],
	[40, 372, 11, 'Subtotal                                $ 68.00'],
	[40, 354, 11, 'Tax (0%)                                 $ 0.00'],
	[40, 318, 14, 'Total                         $ 68.00'],
	[40, 270, 10, 'Thank you for your order.'],
];

const DESIGN_NOTES_LINES: [number, number, number, string][] = [
	[40, 520, 18, 'Design notes: dashboard'],
	[40, 488, 11, 'Spacing         8px grid, 24px between cards'],
	[40, 470, 11, 'Type            Subtitle for card titles'],
	[40, 430, 11, '- Group the filters above the charts'],
	[40, 412, 11, '- One accent per chart, muted gridlines'],
	[40, 394, 11, '- Empty states get a short how-to line'],
	[40, 354, 11, 'Open questions'],
	[40, 336, 11, '- Do the KPI tiles need sparklines?'],
	[40, 270, 10, 'Draft 3, for review.'],
];

/** A one-page PDF receipt, as bytes. pdf.js draws its first page in the tile. */
export function receiptPdf(): Uint8Array {
	return textPdf(RECEIPT_LINES);
}

/** A one-page PDF of design notes, as bytes, for the Queued messages demo. */
export function designNotesPdf(): Uint8Array {
	return textPdf(DESIGN_NOTES_LINES);
}

function textPdf(lines: [number, number, number, string][]): Uint8Array {
	const text = lines
		.map(
			([x, y, size, line]) =>
				`BT /F1 ${size} Tf ${x} ${y} Td (${line.replace(/[()\\]/g, '\\$&')}) Tj ET`,
		)
		.join('\n');
	const objects = [
		'<< /Type /Catalog /Pages 2 0 R >>',
		'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
		'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 595] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
		`<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
		'<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>',
	];
	let pdf = '%PDF-1.4\n';
	const offsets: number[] = [];
	objects.forEach((body, i) => {
		offsets.push(pdf.length);
		pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
	});
	const xref = pdf.length;
	pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
	for (const offset of offsets) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
	pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
	return new TextEncoder().encode(pdf);
}

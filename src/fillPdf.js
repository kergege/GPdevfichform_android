import * as base64js from 'base64-js';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { PDF_BASE64 } from './pdfBase64';

function dataUriToUint8Array(dataUri) {
  const base64 = dataUri.replace(/^data:image\/png;base64,/, '');
  return base64js.toByteArray(base64);
}

export async function fillAndSignPdf(formData, signatures) {
  try {
    const pdfBytes = base64js.toByteArray(PDF_BASE64);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const form = pdfDoc.getForm();
    const page = pdfDoc.getPages()[0];

    const setCheckbox = (name, checked) => {
      try {
        const cb = form.getCheckBox(name);
        checked ? cb.check() : cb.uncheck();
      } catch (e) {}
    };
    setCheckbox('Intrusion', (formData.systemes || []).includes('Intrusion'));
    setCheckbox('Vidéosurveillance', (formData.systemes || []).includes('Vidéosurveillance'));
    setCheckbox('Incendie', (formData.systemes || []).includes('Incendie'));
    setCheckbox('Contrôle daccès', (formData.systemes || []).includes("Contrôle d'accès"));
    setCheckbox('Autres', (formData.systemes || []).includes('Autres'));
    form.flatten();

    const txt = (text, x, y, size = 10) => {
      if (!text) return;
      page.drawText(text, { x, y, size, font, color: rgb(0, 0, 0) });
    };

    // Infos chantier
    txt(formData.site || '',           99.7,  682, 10);
    txt(formData.client || '',         108.3, 667, 10);
    txt(formData.adresse || '',        117.9, 651, 10);
    txt(formData.numeroChantier || '', 148.5, 636, 10);

    // Texte libre "Autres" système — validé x=454.8, y=611, 9pt, max 20 chars
    if ((formData.systemes || []).includes('Autres') && formData.autresSysteme) {
      txt(formData.autresSysteme, 454.8, 611, 9);
    }

    // Date
    txt(formData.date || '', 105.2, 151, 10);

    // Nom formateur — validé x=132, y=131.5, 10pt
    txt(formData.formateur || '', 132, 131.5, 10);

    // Noms participants
    const nomYCenters = [
      558.5, 533.5, 508.6, 483.7, 458.8, 433.9, 409.0, 384.1,
      359.2, 334.2, 309.3, 284.4, 259.5, 234.6, 209.6, 184.7
    ];
    for (let i = 0; i < 16; i++) {
      const nom = formData.participants?.[i]?.nom || '';
      if (nom) txt(nom, 75, nomYCenters[i] - 4, 10);
    }

    // Signatures participants
    const sigRects = [
      [298.8, 546.7, 523.2, 570.2],
      [298.8, 521.8, 523.2, 545.3],
      [298.8, 496.9, 523.2, 520.3],
      [298.8, 472.0, 523.2, 495.5],
      [298.8, 447.1, 523.2, 470.5],
      [298.8, 422.2, 523.2, 445.7],
      [298.8, 397.2, 523.2, 420.7],
      [298.8, 372.4, 523.2, 395.8],
      [298.8, 347.4, 523.2, 370.9],
      [298.8, 322.4, 523.2, 346.0],
      [298.8, 297.6, 523.2, 321.0],
      [298.8, 272.6, 523.2, 296.2],
      [298.8, 247.8, 523.2, 271.2],
      [298.8, 222.8, 523.2, 246.4],
      [298.8, 197.9, 523.2, 221.4],
      [298.8, 173.0, 523.2, 196.4],
    ];

    for (let i = 0; i < 16; i++) {
      const sigData = signatures[`participant_${i}`];
      if (!sigData) continue;
      try {
        const imgBytes = dataUriToUint8Array(sigData);
        const img = await pdfDoc.embedPng(imgBytes);
        const [x1, y1, x2, y2] = sigRects[i];
        const boxW = x2 - x1;
        const boxH = y2 - y1;
        const dims = img.scaleToFit(boxW - 6, boxH - 2);
        page.drawImage(img, {
          x: x1 + (boxW - dims.width) / 2,
          y: y1 + (boxH - dims.height) / 2,
          width: dims.width,
          height: dims.height,
        });
      } catch (e) {}
    }

    // Signature formateur — validée x=389.5, y_bottom=94.5, width=133.5, height=36
    const formateurSig = signatures['formateur'];
    if (formateurSig) {
      try {
        const imgBytes = dataUriToUint8Array(formateurSig);
        const img = await pdfDoc.embedPng(imgBytes);
        const dims = img.scaleToFit(133.5, 36);
        page.drawImage(img, {
          x: 389.5 + (133.5 - dims.width) / 2,
          y: 94.5 + (36 - dims.height) / 2,
          width: dims.width,
          height: dims.height,
        });
      } catch (e) {}
    }

    const filledBytes = await pdfDoc.save();
    return base64js.fromByteArray(filledBytes);

  } catch (err) {
    throw new Error('Erreur remplissage PDF : ' + err.message);
  }
}
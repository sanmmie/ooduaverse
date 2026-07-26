import { jsPDF } from 'jspdf';
import { DbUser, DbWallet } from './authMockService';
import { getAvatarById } from '../components/avatars';

// Helper function to wrap text elegantly in jsPDF
const drawWrappedText = (
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number => {
  const lines = doc.splitTextToSize(text, maxWidth);
  doc.text(lines, x, y);
  return y + lines.length * lineHeight;
};

export const downloadSovereignIdentityPDF = (currentUser: DbUser, activeWallet: DbWallet) => {
  // Create an A6 Landscape (pocket-size credential) PDF
  // A6 dimensions in mm are 148 x 105
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a6',
  });

  const motif = getAvatarById(currentUser.avatarId);

  // ==========================================
  // PAGE 1: SOVEREIGN IDENTITY PASSPORT CARD
  // ==========================================

  // 1. Solid Dark Background Slate (#080A18)
  doc.setFillColor(8, 10, 24);
  doc.rect(0, 0, 148, 105, 'F');

  // 2. Dual Concentric Gold Border Frames (#EAB308)
  doc.setDrawColor(234, 179, 8);
  doc.setLineWidth(0.6);
  doc.rect(4, 4, 140, 97, 'S');

  doc.setDrawColor(234, 179, 8);
  doc.setLineWidth(0.2);
  doc.rect(5.5, 5.5, 137, 94, 'S');

  // Decorative corner crossbeams (Traditional touch)
  doc.setLineWidth(0.3);
  doc.line(4, 8, 8, 4);
  doc.line(144, 8, 140, 4);
  doc.line(4, 97, 8, 101);
  doc.line(144, 97, 140, 101);

  // 3. Header Title Block (Centered)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(234, 179, 8); // Gold
  doc.text('OODUAVERSE SOVEREIGN IDENTITY', 74, 12, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255); // White
  doc.text('ÀPÓTÍ ÌDÁNIMỌ̀  •  CITIZEN CREDENTIAL PASSPORT', 74, 16.5, { align: 'center' });

  doc.setDrawColor(234, 179, 8);
  doc.setLineWidth(0.35);
  doc.line(12, 19, 136, 19);

  // 4. LEFT SIDE: Avatar Box & Motif Details
  // Avatar Frame Box
  doc.setFillColor(15, 23, 42); // dark slate card BG
  doc.rect(10, 24, 34, 34, 'F');
  doc.setDrawColor(30, 41, 59); // Slate-800 border
  doc.setLineWidth(0.4);
  doc.rect(10, 24, 34, 34, 'S');

  // Gold Inner Corners inside avatar box for high-craft feel
  doc.setDrawColor(234, 179, 8);
  doc.setLineWidth(0.35);
  doc.line(10, 28, 14, 24);
  doc.line(44, 28, 40, 24);
  doc.line(10, 54, 14, 58);
  doc.line(44, 54, 40, 58);

  // Abstract Crown Icon inside the box using geometric vectors
  doc.setDrawColor(234, 179, 8);
  doc.setLineWidth(0.45);
  doc.line(18, 44, 36, 44); // base
  doc.line(18, 44, 15, 33); // left up
  doc.line(36, 44, 39, 33); // right up
  doc.line(15, 33, 21, 38); // left peak down
  doc.line(21, 38, 27, 30); // center peak up
  doc.line(27, 30, 33, 38); // right peak down
  doc.line(33, 38, 39, 33); // right peak up
  doc.circle(27, 28, 1, 'F'); // Crown central jewel
  doc.circle(15, 31, 0.7, 'F');
  doc.circle(39, 31, 0.7, 'F');

  // Motif Name & Meaning Text
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(234, 179, 8); // Gold
  doc.text(motif.name.toUpperCase(), 27, 63, { align: 'center' });

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text(`"${motif.meaning}"`, 27, 67, { align: 'center' });

  // Brief Motif Description Wrap
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.5);
  doc.setTextColor(203, 213, 225); // slate-300
  drawWrappedText(doc, motif.description, 10, 71, 34, 2.4);

  // 5. RIGHT SIDE: Citizen Passport Fields
  const labelX = 49;
  const valueX = 49;

  // Display Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text('SOVEREIGN CITIZEN', labelX, 26.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(255, 255, 255);
  doc.text(currentUser.displayName.toUpperCase(), valueX, 31.5);

  // Account Email
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text('CONSOLIDATED LEDGER ACCOUNT', labelX, 37.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(currentUser.email, valueX, 41.5);

  // Sovereign Ledger ID Status
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text('IDENTITY STATUS & PROTOCOL', labelX, 47.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(34, 197, 94); // emerald-500
  doc.text('✓ VALIDATED  •  MUTABLE DELTA-OS IDENTITY', valueX, 51.5);

  // Passport Serial Number / Date Created
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text('PASSPORT ISSUE & SYNC DATE', labelX, 57.5);

  const regDateStr = new Date(currentUser.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text(regDateStr.toUpperCase(), valueX, 61.5);

  // Active Protocols bound tags
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text('ACTIVE EXTENSION BINDINGS', labelX, 67.5);

  let activeExtensions = 'CORE IDENTIFIER';
  if (currentUser.oriki) activeExtensions += '  •  ORÍKI POETRY';
  if (currentUser.attire) activeExtensions += `  •  ${currentUser.attire.yorubaName.toUpperCase()}`;
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(234, 179, 8); // Gold
  doc.text(activeExtensions, valueX, 71.5);

  // 6. BOTTOM FOOTER SECTION: Cryptographic Wallet Key
  doc.setDrawColor(30, 41, 59); // slate-800
  doc.setLineWidth(0.35);
  doc.line(10, 75, 138, 75);

  // Wallet address block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text('SOVEREIGN O-COIN WALLET PUBLIC KEY ADDRESS', 10, 80);

  doc.setFont('courier', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(234, 179, 8); // Gold
  doc.text(activeWallet.address, 10, 85);

  // Ledger Balance block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text('LEDGER BALANCE', 105, 80);

  // Balance Formatter
  let balanceDisplay = '0.00';
  try {
    const val = Number(activeWallet.balance);
    balanceDisplay = val.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  } catch (e) {}

  doc.setFont('courier', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text(`${balanceDisplay} O-COIN`, 105, 85);

  // Small compliance credit line
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text('18-DECIMAL COMPLIANT SECURE DIGITAL LEDGER ADDRESS  •  DELTAOS PASSPORT GENERATED CREDENTIAL', 10, 93);


  // ==========================================
  // PAGE 2: SPIRITUAL & CULTURAL LEDGER (BACK)
  // ==========================================
  doc.addPage();

  // Background Slate
  doc.setFillColor(8, 10, 24);
  doc.rect(0, 0, 148, 105, 'F');

  // Concentric borders
  doc.setDrawColor(234, 179, 8);
  doc.setLineWidth(0.6);
  doc.rect(4, 4, 140, 97, 'S');

  doc.setDrawColor(234, 179, 8);
  doc.setLineWidth(0.2);
  doc.rect(5.5, 5.5, 137, 94, 'S');

  // Decorative corner crossbeams
  doc.setLineWidth(0.3);
  doc.line(4, 8, 8, 4);
  doc.line(144, 8, 140, 4);
  doc.line(4, 97, 8, 101);
  doc.line(144, 97, 140, 101);

  // Header Page 2
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(234, 179, 8);
  doc.text('SPIRITUAL & CULTURAL LEDGER', 74, 12, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text('ÀKỌSÍLẸ̀ Ẹ̀MÍ ÀTI ÀṢÀ  •  SACRED PASSPORT METADATA', 74, 16.5, { align: 'center' });

  doc.setDrawColor(234, 179, 8);
  doc.setLineWidth(0.35);
  doc.line(12, 19, 136, 19);

  // Check if we have Oríki or Virtual Attire bound
  if (currentUser.oriki || currentUser.attire) {
    const leftColX = 10;
    const rightColX = 76;
    const colWidth = 62;

    // Split page vertically with a thin dividing line
    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.2);
    doc.line(74, 24, 74, 92);

    // COLUMN 1: SACRED ORÍKÍ (LEFT)
    if (currentUser.oriki) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(234, 179, 8); // Gold
      doc.text('SACRED ORÍKÍ (PRAISE POETRY)', leftColX, 26);

      doc.setFont('times', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);
      
      // Yoruba diacritized text in beautiful Times Italic
      const nextY = drawWrappedText(doc, currentUser.oriki.yorubaText, leftColX, 32, colWidth, 3.5);

      // Line separator for translation
      doc.setDrawColor(30, 41, 59);
      doc.setLineWidth(0.2);
      const lineY = Math.min(nextY + 2, 70);
      doc.line(leftColX, lineY, leftColX + colWidth, lineY);

      // English Translation
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.2);
      doc.setTextColor(203, 213, 225);
      doc.text('ENGLISH TRANSLATION:', leftColX, lineY + 4);
      
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(6);
      doc.setTextColor(148, 163, 184);
      drawWrappedText(doc, currentUser.oriki.englishTranslation, leftColX, lineY + 7.5, colWidth, 2.7);
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(148, 163, 184);
      doc.text('SACRED ORÍKÍ POETRY', leftColX, 26);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      drawWrappedText(
        doc,
        'Oríki praise poetry has not yet been woven for this passport. Visit the registry workspace to invoke the Royal Bard and generate your ancestral chants.',
        leftColX,
        34,
        colWidth,
        3.5
      );
    }

    // COLUMN 2: VIRTUAL ATTIRE (RIGHT)
    if (currentUser.attire) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(234, 179, 8); // Gold
      doc.text('BOUND VIRTUAL ATTIRE', rightColX, 26);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text(currentUser.attire.yorubaName.toUpperCase(), rightColX, 32);

      doc.setFont('helvetica', 'italic');
      doc.setFontSize(6.8);
      doc.setTextColor(148, 163, 184);
      doc.text(`"${currentUser.attire.attireName}"`, rightColX, 35.5);

      // Category & Colors
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(234, 179, 8);
      doc.text('CATEGORY:', rightColX, 42);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(255, 255, 255);
      doc.text(currentUser.attire.outfitCategory, rightColX + 16, 42);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(234, 179, 8);
      doc.text('COLORS:', rightColX, 46.5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(255, 255, 255);
      doc.text(`${currentUser.attire.primaryColor} & ${currentUser.attire.secondaryColor}`, rightColX + 16, 46.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(234, 179, 8);
      doc.text('PATTERN:', rightColX, 51);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(255, 255, 255);
      doc.text(currentUser.attire.textilePattern, rightColX + 16, 51);

      // Cultural Significance Box
      doc.setDrawColor(30, 41, 59);
      doc.setLineWidth(0.2);
      doc.line(rightColX, 55, rightColX + colWidth, 55);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(148, 163, 184);
      doc.text('CULTURAL SIGNIFICANCE:', rightColX, 59.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);
      doc.setTextColor(203, 213, 225);
      drawWrappedText(doc, currentUser.attire.culturalSignificance, rightColX, 63.5, colWidth, 2.7);
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(148, 163, 184);
      doc.text('VIRTUAL TRADITIONAL ATTIRE', rightColX, 26);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      drawWrappedText(
        doc,
        'Virtual traditional attire has not yet been designed for this passport. Seek the master weavers inside the registry workspace to customize your royal Yoruba garments.',
        rightColX,
        34,
        colWidth,
        3.5
      );
    }
  } else {
    // Beautiful warning notice that spiritual ledger is unwritten
    doc.setFillColor(15, 23, 42);
    doc.rect(14, 26, 120, 52, 'F');
    doc.setDrawColor(234, 179, 8);
    doc.setLineWidth(0.3);
    doc.rect(14, 26, 120, 52, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(234, 179, 8);
    doc.text('SPIRITUAL LEDGER PROTOCOL OF THE ANCESTORS', 74, 34, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text('Your sacred spiritual records are waiting to be written.', 74, 40, { align: 'center' });

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    
    const introText = 
      'Use the Oríki Praise Generator below to trigger the Gemini bardic protocol and craft your personalized Yoruba praise poetry, then save it securely to bind it to your passport.\n\nThen, use the Aṣọ-Kàrà Master Weaver to design your virtual Agbádá or traditional attire with tailored color patterns, making your printout fully double-sided with sovereign cultural majesty.';
    
    drawWrappedText(doc, introText, 18, 46, 112, 3.5);
  }

  // Save the PDF
  const safeName = currentUser.displayName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  doc.save(`sovereign_passport_${safeName}.pdf`);
};

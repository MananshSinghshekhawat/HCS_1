import { Request, Response } from 'express';
import Consultation from '../models/Consultation';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';

// @desc    Generate and Download E-Prescription
// @route   POST /api/prescriptions/:id/generate
// @access  Private (Doctor)
export const generatePrescription = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { medications, instructions } = req.body;

  try {
    const consultation = await Consultation.findById(id).populate('doctor', 'firstName lastName').populate('patient', 'firstName lastName');
    
    if (!consultation) {
      res.status(404).json({ message: 'Consultation not found' });
      return;
    }

    // Assign prescription data to DB
    consultation.prescription = {
      medications,
      instructions,
      issuedAt: new Date(),
    };

    // Ensure directory exists
    const dir = path.join(__dirname, '../../uploads/prescriptions');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    const filename = `prescription-${id}-${Date.now()}.pdf`;
    const filePath = path.join(dir, filename);

    // Create a PDF Document
    const doc = new PDFDocument({ margin: 50 });
    const writeStream = fs.createWriteStream(filePath);
    doc.pipe(writeStream);

    // Header
    doc.fontSize(20).text('HCS E-Prescription', { align: 'center' });
    doc.moveDown();
    
    // Doctor Info
    const docRef: any = consultation.doctor;
    doc.fontSize(12).text(`Doctor: Dr. ${docRef.firstName} ${docRef.lastName}`);
    doc.text(`Date: ${consultation.prescription.issuedAt.toLocaleDateString()}`);
    doc.moveDown();

    // Patient Info
    const patRef: any = consultation.patient;
    doc.text(`Patient: ${patRef.firstName} ${patRef.lastName}`);
    doc.text(`Consultation ID: ${id}`);
    doc.moveDown();
    
    // Divider
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();

    // Rx Section
    doc.fontSize(16).text('Rx (Medications)');
    doc.fontSize(12);
    medications.forEach((med: string, i: number) => {
      doc.text(`${i + 1}. ${med}`);
    });
    doc.moveDown();

    // Instructions
    doc.fontSize(16).text('Instructions');
    doc.fontSize(12).text(instructions);
    doc.moveDown(2);

    // Generate Verification QR Code
    // In a real app, this URLs points to a public verify page.
    const verifyUrl = `http://localhost:5173/verify-prescription/${id}`;
    const qrDataUrl = await QRCode.toDataURL(verifyUrl);
    
    // Embed QR in PDF
    // Remove the prefix from data URL to get base64
    const base64Data = qrDataUrl.replace(/^data:image\/png;base64,/, "");
    const qrImageBuffer = Buffer.from(base64Data, 'base64');
    
    doc.image(qrImageBuffer, 50, doc.y, { width: 100 });
    doc.text('Scan to Verify Authenticity', 160, doc.y + 40);

    // Finalize PDF
    doc.end();

    writeStream.on('finish', async () => {
      const pdfUrl = `/uploads/prescriptions/${filename}`;
      if (consultation.prescription) {
         consultation.prescription.pdfUrl = pdfUrl;
      }
      await consultation.save();

      res.status(200).json({
        message: 'Prescription generated successfully',
        prescription: consultation.prescription
      });
    });

  } catch (error: any) {
    console.error('Error generating prescription:', error);
    res.status(500).json({ message: 'Failed to generate prescription' });
  }
};

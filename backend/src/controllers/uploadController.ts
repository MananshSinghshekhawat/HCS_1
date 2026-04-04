import { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import tesseract from 'tesseract.js';
import OpenAI from 'openai';
import Consultation from '../models/Consultation';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Setup Multer Storage
const storage = multer.diskStorage({
  destination(req: Request, file: any, cb: (error: Error | null, destination: string) => void) {
    const dir = 'uploads/';
    if (!fs.existsSync(dir)){
        fs.mkdirSync(dir);
    }
    cb(null, dir);
  },
  filename(req: Request, file: any, cb: (error: Error | null, filename: string) => void) {
    cb(
      null,
      `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`
    );
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

// @desc    Upload Medical Report, Perform OCR, Generate AI Summary
// @route   POST /api/upload/:consultationId
// @access  Private
export const uploadMedicalReport = async (req: Request, res: Response): Promise<void> => {
  const { consultationId } = req.params;
  const file = (req as any).file;

  if (!file) {
    res.status(400).json({ message: 'No file uploaded' });
    return;
  }

  try {
    const consultation = await Consultation.findById(consultationId);
    if (!consultation) {
      res.status(404).json({ message: 'Consultation not found' });
      return;
    }

    const fileUrl = `/uploads/${file.filename}`;
    const fileType = file.mimetype;
    let extractedText = '';
    let aiSummary = '';

    // If it's an image, perform OCR
    if (fileType.startsWith('image/')) {
      try {
        const { data: { text } } = await tesseract.recognize(file.path, 'eng');
        extractedText = text.trim();

        if (extractedText) {
          // Generate AI Summary
          const prompt = `You are a medical AI assistant. Analyze the following OCR-extracted text from a patient's medical report or prescription:
          ---
          ${extractedText}
          ---
          Provide a highly concise 3-line clinical summary of the key findings, diagnosis, or prescribed medications so a doctor can instantly understand it without reading the full report. Keep it strictly to 3 bullet points.`;

          const aiResponse = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'system', content: prompt }],
          });

          aiSummary = aiResponse.choices[0].message.content || 'Could not generate summary.';
        } else {
            aiSummary = 'No readable text found in image.';
        }
      } catch (ocrError) {
        console.error('OCR/AI Processing failed:', ocrError);
        aiSummary = 'AI Processing failed for this image.';
      }
    } else if (file.originalname.endsWith('.dcm')) {
        // It's a DICOM file, handle normally without OCR
        aiSummary = 'DICOM Imaging File - View in Dashboard';
    }

    // Append to consultation
    const reportData = {
      fileUrl,
      fileType: file.originalname.endsWith('.dcm') ? 'application/dicom' : fileType,
      aiSummary,
      extractedText
    };

    if (!consultation.medicalReports) {
      consultation.medicalReports = [];
    }
    consultation.medicalReports.push(reportData);
    await consultation.save();

    res.status(201).json({
      message: 'File uploaded successfully',
      report: reportData
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: 'Server error during upload process' });
  }
};

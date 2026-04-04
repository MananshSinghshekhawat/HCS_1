import { Request, Response } from 'express';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// @desc    Generate a clinical summary from a chat transcript
// @route   POST /api/ai/scribe
// @access  Private (Doctor)
export const generateScribeSummary = async (req: Request, res: Response): Promise<void> => {
  const { transcript } = req.body;
  
  if (!transcript) {
    res.status(400).json({ message: 'Transcript is required' });
    return;
  }

  try {
    const prompt = `You are an expert medical scribe. Analyze the following consultation transcript or dictated notes:
    ---
    ${transcript}
    ---
    Generate a formal "Doctor's Note" including:
    1. Chief Complaint
    2. History of Present Illness
    3. Assessment
    4. Plan / Prescription Draft

    Keep it concise, professional, and formatted in Markdown. Return ONLY the Markdown text.`;

    const aiResponse = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'system', content: prompt }],
    });

    res.status(200).json({ summary: aiResponse.choices[0].message.content });
  } catch (error: any) {
    console.error('OpenAI Scribe Error:', error);
    res.status(500).json({ message: 'Error generating AI summary' });
  }
};

// @desc    Check Drug Interactions & Contraindications
// @route   POST /api/ai/check-interactions
// @access  Private (Doctor)
export const checkInteractions = async (req: Request, res: Response): Promise<void> => {
  const { medications } = req.body;

  if (!medications || !Array.isArray(medications) || medications.length === 0) {
    res.status(400).json({ message: 'Please provide an array of medications to check.' });
    return;
  }

  // If only one medication, interactions are less relevant, but we can check for general warnings
  const prompt = `You are a clinical pharmacologist AI. Review the following list of medications:
  [${medications.join(', ')}]
  
  Analyze the list exclusively for severe drug-drug interactions or critical contraindications. 
  Respond strictly in JSON format matching this structure:
  {
    "hasInteraction": boolean,
    "severity": "High" | "Moderate" | "Low" | "None",
    "warningMessage": "A concise explanation of the interaction if present, or a 'Safe to prescribe' message."
  }`;

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'system', content: prompt }],
      response_format: { type: 'json_object' }
    });

    const aiResponse = completion.choices[0].message.content;
    const result = aiResponse ? JSON.parse(aiResponse) : { hasInteraction: false, severity: 'None', warningMessage: 'Safe' };

    res.status(200).json(result);
  } catch (error: any) {
    console.error('AI Interaction Error:', error);
    res.status(500).json({ message: 'Failed to verify drug interactions.' });
  }
};

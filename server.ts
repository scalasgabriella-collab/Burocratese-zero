import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, Schema } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));

// Initialize Gemini AI
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey || '' });

// API Endpoint for decoding bureaucratic/legal text
app.post('/api/decode', async (req, res) => {
  try {
    const { text, image, mimeType } = req.body;

    if (!text && !image) {
      return res.status(400).json({ error: 'Inserisci del testo o carica un documento/immagine.' });
    }

    if (!apiKey) {
      return res.status(500).json({ 
        error: 'Chiave API Gemini non configurata. Configura GEMINI_API_KEY nelle impostazioni.' 
      });
    }

    // Prepare contents for Gemini
    const contents: any[] = [];
    
    let promptIntro = `Sei "Burocratese Zero", un esperto di comunicazione pubblica chiara, inclusiva e accessibile per tutti (inclusi studenti, docenti, anziani e persone con DSA).
Analizza il documento o testo burocratico fornito e restituisci una decodifica strutturata in italiano semplice, rigoroso, chiaro e privo di gergo tecnico.

Devi restituire ESATTAMENTE un oggetto JSON valido con la seguente struttura:
{
  "summary": "Sintesi in 3-4 righe chiare e dirette (cosa significa in poche parole).",
  "actions": [
    "Azione pratica 1 (es. Presentare domanda entro il...)",
    "Azione pratica 2...",
    "Azione pratica 3..."
  ],
  "deadlinesAndRisks": "Descrizione delle scadenze importanti e dei rischi/conseguenze se non si agisce (oppure 'Nessuna scadenza urgente o rischio particolare').",
  "glossary": [
    {
      "term": "Termine burocratico 1",
      "definition": "Spiegazione semplice e accessibile del termine"
    },
    {
      "term": "Termine burocratico 2",
      "definition": "Spiegazione semplice e accessibile"
    }
  ],
  "originalTitleDetected": "Eventuale titolo o oggetto del documento individuato (es. Circolare n. 45 - Iscrizioni)"
}

Assicurati che tutto il testo sia estremamente chiaro, privo di parole difficili non spiegate, formattato con cura e utile per chi ha difficoltà di comprensione o DSA.`;

    if (image) {
      // image is base64 string
      const cleanBase64 = image.replace(/^data:image\/[a-z]+;base64,/, '');
      contents.push({
        inlineData: {
          data: cleanBase64,
          mimeType: mimeType || 'image/jpeg'
        }
      });
    }

    if (text) {
      promptIntro += `\n\nTesto da decodificare:\n"""\n${text}\n"""`;
    }

    contents.push(promptIntro);

    // Use gemini-3.5-flash-lite as requested
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: contents,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      }
    });

    const rawText = response.text;
    if (!rawText) {
      throw new Error('Nessuna risposta ricevuta dal modello.');
    }

    let parsedResult;
    try {
      // Clean up markdown code blocks if present
      const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
      parsedResult = JSON.parse(cleaned);
    } catch (parseErr) {
      console.error('JSON parse error:', rawText);
      return res.status(500).json({ error: 'Errore nel parsing della risposta AI.', raw: rawText });
    }

    return res.json(parsedResult);

  } catch (error: any) {
    console.error('Error in /api/decode:', error);
    return res.status(500).json({ error: error.message || 'Errore interno del server durante la decodifica.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

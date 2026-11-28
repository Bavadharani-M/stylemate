import express from 'express';
import dotenv from 'dotenv';
import Replicate from 'replicate';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();
const app = express();
const PORT = Number(process.env.PORT || 3000);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.get('/api/health', (_req, res) => res.json({ ok: true, providerConfigured: Boolean(process.env.REPLICATE_API_TOKEN) }));

app.post('/api/try-on', async (req, res) => {
  try {
    if (!process.env.REPLICATE_API_TOKEN) {
      return res.status(503).json({ error: 'AI backend is not configured. Add REPLICATE_API_TOKEN to your .env file and restart the server.' });
    }
    const { personImage, garmentImageUrl, garmentName, garmentDescription, category } = req.body || {};
    if (typeof personImage !== 'string' || !personImage.startsWith('data:image/')) {
      return res.status(400).json({ error: 'Upload a JPG, PNG, or WebP photo first.' });
    }
    if (personImage.length > 12 * 1024 * 1024) {
      return res.status(413).json({ error: 'Photo is too large. Please choose an image under about 8 MB.' });
    }
    if (typeof garmentImageUrl !== 'string') return res.status(400).json({ error: 'No garment image was provided.' });
    const parsedUrl = new URL(garmentImageUrl);
    if (parsedUrl.protocol !== 'https:' || !['images.unsplash.com'].includes(parsedUrl.hostname)) {
      return res.status(400).json({ error: 'This demo backend only accepts HTTPS garment images from the configured product image host.' });
    }

    const base64Match = personImage.match(/^data:image\/(png|jpeg|jpg|webp);base64,([\s\S]+)$/i);
    if (!base64Match) return res.status(400).json({ error: 'Unsupported photo format. Please use JPG, PNG, or WebP.' });
    const mime = base64Match[1].toLowerCase() === 'jpg' ? 'jpeg' : base64Match[1].toLowerCase();
    const personBuffer = Buffer.from(base64Match[2], 'base64');
    if (!personBuffer.length) return res.status(400).json({ error: 'The uploaded photo could not be read.' });

    const garmentResponse = await fetch(garmentImageUrl, { signal: AbortSignal.timeout(30000) });
    if (!garmentResponse.ok) throw new Error('Could not load the selected product image. Please choose another dress.');
    const garmentBuffer = Buffer.from(await garmentResponse.arrayBuffer());
    if (garmentBuffer.length > 10 * 1024 * 1024) throw new Error('The product image is too large to process.');

    const replicate = new Replicate({ auth: process.env.REPLICATE_API_TOKEN });
    const productCategory = String(category || '').toLowerCase();
    let modelCategory = 'upper_body';
    if (productCategory.includes('dress')) modelCategory = 'dresses';
    else if (productCategory.includes('bottom')) modelCategory = 'lower_body';
    else if (productCategory.includes('accessor')) {
      return res.status(400).json({ error: 'This virtual try-on model supports clothing, not bags or shoes. Please select a dress, top, set, or jacket.' });
    }

    const input = {
      human_img: `data:image/${mime};base64,${personBuffer.toString('base64')}`,
      garm_img: `data:${garmentResponse.headers.get('content-type') || 'image/jpeg'};base64,${garmentBuffer.toString('base64')}`,
      garment_des: String(garmentDescription || garmentName || 'fashion garment').slice(0, 500),
      category: modelCategory,
      crop: true,
      steps: 30,
      seed: 42
    };
    const output = await replicate.run('cuuupid/idm-vton:0513734a452173b8173e907e3a59d19a36266e55b48528559432bd21c7d7e985', { input });
    const imageUrl = typeof output?.url === 'function' ? output.url() : (Array.isArray(output) ? String(output[0]) : String(output));
    if (!imageUrl.startsWith('https://')) throw new Error('The AI provider returned an invalid image URL.');
    res.json({ imageUrl, model: 'IDM-VTON' });
  } catch (error) {
    console.error('Virtual try-on error:', error);
    res.status(500).json({ error: error?.message || 'AI try-on failed. Please try again.' });
  }
});

app.listen(PORT, () => {
  console.log(`StyleMate is running at http://localhost:${PORT}`);
  if (!process.env.REPLICATE_API_TOKEN) console.log('Add REPLICATE_API_TOKEN to .env to enable AI try-on.');
});

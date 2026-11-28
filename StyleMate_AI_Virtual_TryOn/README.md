# StyleMate — AI Virtual Try-On update

This package keeps the existing StyleMate storefront and adds a real AI try-on request using the Replicate IDM-VTON model. The old canvas overlay remains as a preview until an AI result is generated.

## Important license note
The included `cuuupid/idm-vton` model is labeled **non-commercial use only** on Replicate. It is suitable only where its license permits your use (for example, an allowed non-commercial demo). For a commercial launch, choose a model/API with an appropriate commercial license and update the model call in `server.js`. AI try-on is an approximation and cannot guarantee exact fit, color, or face preservation.

## Run on Windows
1. Install Node.js LTS from https://nodejs.org/ if it is not installed.
2. Extract this ZIP to a folder.
3. Open that folder in VS Code.
4. In VS Code choose **Terminal → New Terminal**.
5. Run `npm install`.
6. Copy `.env.example` to a new file named `.env`.
7. Create a Replicate account and token at https://replicate.com/account/api-tokens, then put the token after `REPLICATE_API_TOKEN=` in `.env`. Keep `.env` private; never upload it to GitHub.
8. Run `npm start`.
9. Open http://localhost:3000 (do not double-click `index.html` or use `file:///...`, because the AI endpoint requires the local server).
10. Open a product that is a dress/top/jacket/set, go to Virtual Try-On, upload a clear photo, and click **Generate AI Try-On**.

## Notes
- AI generation uses a paid third-party service in many cases; check current model pricing before use.
- This demo sends the uploaded photo and selected garment image to the AI provider for processing. Obtain user consent and provide a privacy notice before using it with other people's photos.
- The demo model supports dresses, upper-body clothing, and lower-body clothing. Bags and shoes are intentionally excluded.
- Product images are hosted by Unsplash in the original storefront. If you change image hosts, update the host allow-list in `server.js`.
- For deployment, deploy the Node server and set `REPLICATE_API_TOKEN` as a server-side environment variable in your hosting provider. Do not put the token in `index.html`.

## Added shopping flow (college-project demo)
The updated storefront keeps the existing catalog and virtual try-on screen and adds:
- Checkout delivery address form
- Payment method selection (Cash on Delivery or simulated UPI/Card)
- Order confirmation with an order ID
- Demo order history and tracking timeline (open **Orders** in the header)
- 1–5 star reviews and feedback form

**Payment and delivery are simulations only.** This version does not process real payments or book a courier. It does not collect card numbers, CVV, UPI PIN, or bank credentials. Demo orders and reviews are stored in the browser's localStorage on that device. The AI try-on API remains configured separately in `.env` as described above.

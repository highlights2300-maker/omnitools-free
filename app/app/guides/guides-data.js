// Original, plain-English guides. Each one is written for a reader who has a real task and is tied to the QuickZeta
// tool that does it. No ratings, reviews, statistics or claims we cannot back up. Not legal, tax or financial advice.
export const GUIDES_UPDATED = "2026-12-29";
export const GUIDE_AUTHOR = "The QuickZeta team";

import { EXTRA } from "./guides-extra.js";

const BASE = [
  {
    slug: "how-to-merge-pdf-files",
    seoTitle: "How to Merge PDF Files Privately",
    title: "How to merge PDF files without uploading them anywhere",
    description: "Combine several PDFs into one in the right order, check the result, and keep private documents on your own device.",
    tools: ["pdf-merger", "pdf-splitter", "pdf-compressor"],
    intro: "Merging PDFs sounds trivial until the file is a contract, a tax return or a CV. Many online mergers upload your documents to a server you know nothing about. This guide shows how to combine PDFs in the right order, how to check the result, and what to do when the merged file turns out too large.",
    sections: [
      { h: "Before you start: get the order right", p: ["Decide the final order on paper first: cover page, main document, then attachments is the usual pattern. Rename the files so they sort the way you want (01-cover.pdf, 02-report.pdf). QuickZeta's PDF Merger lets you reorder after adding files, but a sensible naming habit saves time with a dozen files.", "Remove duplicates and anything you do not want to share. A merged PDF has no 'undo', so a draft page left in is easy to send by accident."] },
      { h: "Merging step by step", p: ["Open the PDF Merger, add your files, drag them into order, and press Merge. The merged file is built in your browser with the pdf-lib library, so the documents are not sent to our servers: you can verify this by opening your browser's network panel while merging.", "Download the result and open it before you send it anywhere. Scroll through every page: check the page count equals the sum of your inputs and that landscape pages were not cropped."] },
      { h: "If the merged PDF is too big", p: ["Email limits commonly sit around 20 to 25 MB. If your merged file is larger, the PDF Compressor can re-render pages as optimised images. Be aware of the trade-off: this method flattens pages into pictures, so text in the compressed copy is no longer selectable or searchable. Keep the original for anything that must stay searchable, and send the compressed copy only where appearance matters.", "Alternatively, split the file with the PDF Splitter and send two smaller parts."] },
      { h: "What merging does not do", p: ["Merging does not remove metadata, comments or hidden text inside the original files; it simply joins their pages. Password-protected PDFs must be unlocked first. Forms and bookmarks from the originals may not carry over, so check anything interactive."] },
    ],
    faq: [
      ["Are my PDFs uploaded when I merge them?", "No. The merge runs in your browser. You can confirm by watching the network tab: no document data is sent while merging."],
      ["Is there a page or file limit?", "There is no fixed limit in the tool, but very large files depend on your device's memory. If the browser becomes slow, merge in two batches."],
      ["Can I merge password-protected PDFs?", "Not directly. Remove the password using the program that created the file first, then merge."],
    ],
  },
  {
    slug: "how-to-compress-a-pdf",
    title: "How to compress a PDF (and what you give up)",
    description: "Why PDFs get big, how compression works, and the honest trade-off between file size and selectable text.",
    tools: ["pdf-compressor", "pdf-merger", "image-compressor"],
    intro: "A scanned contract can easily reach 30 MB, which many mail systems and upload forms reject. Compression can fix that, but every method trades something away. Here is how to choose the right one.",
    sections: [
      { h: "Why PDFs are large", p: ["Most size comes from images: scans, photos and screenshots. A page of plain text is tiny; a page that is a photograph of text is not. Embedded fonts and unused objects add a little more.", "So the biggest wins come from reducing image resolution and quality, not from clever tricks on the text."] },
      { h: "How QuickZeta compresses", p: ["The PDF Compressor draws each page into an image, re-encodes it at a lower quality, and builds a new PDF from those images. The work happens in your browser, so the document is not uploaded.", "The honest cost: because pages become pictures, text in the result cannot be selected, searched or read by screen readers. If you need searchable text, keep the original or use a desktop tool that optimises images inside the PDF without flattening it."] },
      { h: "Choosing quality", p: ["For on-screen reading, a medium quality is usually fine. For documents that will be printed, or contain small print, keep quality higher and accept a larger file. Always open the result and zoom into the smallest text before sending.", "If a file is still too large, split it with the PDF Splitter and send in parts, or remove pages you do not need."] },
      { h: "When not to compress", p: ["Do not replace legal originals or archives with flattened copies. Keep the original for your records and treat the compressed file as a delivery copy."] },
    ],
    faq: [
      ["Will compression reduce quality?", "Yes, by design: images are re-encoded at lower quality. Check the result before sending."],
      ["Why can't I select text in the compressed PDF?", "The method turns each page into an image. Keep the original if you need searchable text."],
      ["Is there a size limit?", "No fixed limit, but very large PDFs depend on your device's memory and may take time."],
    ],
  },
  {
    slug: "how-to-compress-images-for-the-web",
    seoTitle: "Compress Images for the Web, Keep Quality",
    title: "How to compress images for the web without visible quality loss",
    description: "Pick the right size, format and quality so pages load fast and photos still look good.",
    tools: ["image-compressor", "image-format-converter", "image-cropper"],
    intro: "Oversized images are the most common reason a web page feels slow. The good news: a few simple choices usually cut file size by more than half without anyone noticing.",
    sections: [
      { h: "Start with the display size", p: ["An image shown 800 pixels wide does not need to be 4,000 pixels wide. Resize first (the Image Cropper & Resizer can do this), then compress. Resizing alone often removes most of the weight.", "As a rule of thumb, export at about twice the displayed width to stay sharp on high-density screens, and no more."] },
      { h: "Choose a format", p: ["Photographs: JPG or WebP. Graphics with flat colours, text or transparency: PNG or WebP. WebP is usually smaller than JPG at similar quality and is supported by current browsers; JPG remains the safest choice for email and older software.", "See our guide to JPG, PNG and WebP for a full comparison."] },
      { h: "Set the quality", p: ["For JPG and WebP, a quality around 70 to 80 percent is a common starting point for photos. Lower it until you can just see artefacts, then step back up a little. The Image Compressor shows the before and after size so you can judge the saving.", "PNG is lossless, so the quality slider does not apply; to shrink a PNG, reduce its dimensions or convert photos to WebP or JPG."] },
      { h: "Check the result", p: ["View the compressed image at the size it will be shown, not zoomed in. Look at gradients (skies, skin) where banding appears first. Transparent PNGs converted to JPG get a white background, because JPG has no transparency."] },
    ],
    faq: [
      ["Does the Image Compressor upload my photos?", "No. Images are re-encoded in your browser using the canvas API."],
      ["Does compression remove EXIF data like location?", "Re-encoding through a canvas normally drops EXIF metadata, but check the output with a metadata viewer if privacy matters."],
      ["What quality should I use?", "Around 70 to 80 percent suits most photos; adjust to taste."],
    ],
  },
  {
    slug: "jpg-vs-png-vs-webp",
    seoTitle: "JPG vs PNG vs WebP: Which to Use?",
    title: "JPG vs PNG vs WebP: which image format should you use?",
    description: "A practical comparison of the three most common web image formats and when each one wins.",
    tools: ["image-format-converter", "image-compressor", "image-to-pdf"],
    intro: "Three formats cover almost every image you will meet online. Choosing the wrong one costs you either quality or file size. This guide gives you a quick decision rule and the reasons behind it.",
    sections: [
      { h: "JPG: photographs and universal compatibility", p: ["JPG uses lossy compression tuned for photographs: smooth colour gradients compress very well. It has no transparency and repeated re-saving degrades quality. Every device and program opens it, which makes it the safe choice for email attachments and printing services."] },
      { h: "PNG: sharp graphics and transparency", p: ["PNG is lossless, so screenshots, logos, diagrams and text stay crisp, and it supports transparency. The price is size: a photograph saved as PNG is often several times larger than the same photo as JPG."] },
      { h: "WebP: smaller files for the web", p: ["WebP can do lossy or lossless compression and transparency, and is typically smaller than JPG or PNG at comparable quality. Current browsers support it. Some older software and a few upload forms still reject it, so keep a JPG or PNG copy when sending files to other people."] },
      { h: "A quick rule", p: ["Photo for your own website: WebP (or JPG). Logo or screenshot: PNG or lossless WebP. Anything going to a stranger's system or a print shop: JPG or PNG. The Image Format Converter changes between them in your browser; note that converting transparent PNG to JPG fills transparency with white, and that BMP output is uncompressed and large."] },
    ],
    faq: [
      ["Which format is best for email?", "JPG for photos and PNG for graphics are the safest because every client opens them."],
      ["Does converting PNG to JPG improve quality?", "No. Converting never adds detail; it can only keep or lose it."],
      ["Can I convert without uploading?", "Yes, QuickZeta converts in your browser."],
    ],
  },
  {
    slug: "how-to-write-an-invoice",
    seoTitle: "How to Write an Invoice That Gets Paid",
    title: "How to write a clear invoice that gets paid on time",
    description: "What to include on an invoice, how to calculate totals correctly, and common mistakes that delay payment.",
    tools: ["invoice-generator", "quote-builder", "receipt-generator"],
    intro: "An invoice is both a request for money and a record for your accounts. Clear invoices get paid faster because the client does not have to ask questions. This guide covers the essentials. It is general information, not legal or tax advice: requirements differ by country, so check your local rules.",
    sections: [
      { h: "What every invoice should contain", p: ["Use the word 'Invoice' and a unique invoice number. Add your business name and contact details, the client's name and address, the invoice date and the due date. List each item with a description, quantity and price, then show subtotal, tax and total with the currency.", "Many countries require extra details, such as a tax registration number or specific wording. If you are registered for sales tax or VAT, check what your tax authority requires."] },
      { h: "Get the maths exactly right", p: ["Totals should be calculated in whole cents and rounded consistently. QuickZeta's invoice tool does this exactly: for example a 8.25 percent tax on 910.00 gives 75.08, not a floating-point approximation. Always glance at the total before sending.", "Keep a numbering scheme (INV-1001, INV-1002) and never reuse a number."] },
      { h: "Payment terms that work", p: ["State the due date explicitly ('Due 14 January 2027') instead of only 'net 14'. Say how to pay and include references the client must quote. Short terms and easy payment methods are the biggest levers for being paid sooner."] },
      { h: "Sending it", p: ["Use Print / Save as PDF to produce a PDF, then email it. The invoice is built on your device; your client list and prices are not sent to QuickZeta. Keep a copy: your invoice data is not stored by the tool, so save the PDF."] },
    ],
    faq: [
      ["Does this tool keep my invoices?", "No. It does not store or upload them; save the PDF you create."],
      ["Can I add tax?", "Yes, enter a tax rate and the tool calculates it. Check which rate applies to you."],
      ["Is a generated invoice legally valid?", "Requirements vary by country. Check your local rules or ask an accountant."],
    ],
  },
  {
    slug: "how-to-create-a-strong-password",
    seoTitle: "How to Create a Strong Password",
    title: "How to create a strong password you can actually use",
    description: "Length beats complexity: how long, how random, and how to manage passwords safely.",
    tools: ["password-generator", "hash-generator"],
    intro: "Most account takeovers come from reused or guessable passwords, not from clever hacking. A few habits protect you far better than adding an exclamation mark to your pet's name.",
    sections: [
      { h: "Length and randomness matter most", p: ["Each extra character multiplies the number of guesses an attacker needs. A random password of 16 or more characters is far stronger than a short complex one. Randomness matters because attackers try human patterns first: names, dates, keyboard walks and common substitutions like '@' for 'a'."] },
      { h: "Generating one", p: ["The Password Generator builds passwords in your browser with the Web Crypto random number generator and picks characters without bias; nothing is sent anywhere. Choose a length, keep all character types on, and generate. If a site rejects symbols, switch them off and add length instead. Turning on 'exclude ambiguous characters' avoids confusing i, l, I, 1, L, o, O and 0 when you must type a password by hand."] },
      { h: "Use a password manager and unique passwords", p: ["Use a different password for every account, so one leak cannot open the rest. You cannot memorise dozens of 16-character passwords, so use a reputable password manager and memorise one long passphrase for it. Turn on two-factor authentication for email, banking and anything that can reset other accounts."] },
      { h: "Things to avoid", p: ["Do not email passwords to yourself, store them in a notes file next to your documents, or reuse a variation ('Summer2026!', 'Summer2027!'). If a service reports a breach, change that password and anywhere you reused it."] },
    ],
    faq: [
      ["Are generated passwords sent to your server?", "No. They are created in your browser and never leave it."],
      ["How long should a password be?", "16 characters or more for random passwords is a sensible default."],
      ["Is a passphrase better than a random password?", "A long random passphrase of several unrelated words is strong and easier to type; use random passwords for anything stored in a manager."],
    ],
  },
  {
    slug: "how-to-make-a-qr-code-that-scans",
    title: "How to make a QR code that scans every time",
    description: "Size, contrast, content length and testing: the practical rules for QR codes that work on posters, cards and screens.",
    tools: ["qr-code-generator", "business-card-designer"],
    intro: "A QR code that fails to scan is worse than none. Almost every failure comes from the same few causes: too small, too little contrast, too much data, or never testing the printed result.",
    sections: [
      { h: "Keep the content short", p: ["A QR code stores data as a pattern of squares: the more characters, the denser the squares, and the harder it is to scan at small sizes. Use a short URL, and point it at a page that holds the details. Avoid tracking parameters you do not need."] },
      { h: "Contrast and size", p: ["Use dark modules on a light background. Inverted codes (light on dark) fail on many scanners, and low-contrast brand colours are a common cause of failure. For print, a code about 2 cm (0.8 in) square is a practical minimum for close scanning; make it larger if people will scan from a distance. Leave a clear blank margin around it."] },
      { h: "Wi-Fi codes", p: ["The Wi-Fi mode encodes your network name and password so guests can join by scanning. Special characters such as semicolons, colons, commas, quotes and backslashes must be escaped inside the code; the generator does this for you. Anyone who scans the code gets the password, so print it only where you are happy for guests to see it."] },
      { h: "Test before you print", p: ["Download the PNG, then scan it with at least two different phones from the distance it will really be viewed. Test the printed proof, not just the screen. Remember that a QR code for a link is permanent once printed: use a URL you control and will keep alive."] },
    ],
    faq: [
      ["Does the QR code expire?", "No. A code simply stores the text; it works as long as the link or content works."],
      ["Is the content sent to a server?", "No. The code is generated in your browser."],
      ["What size should it be on a business card?", "Aim for about 2 cm square and test with several phones before printing a batch."],
    ],
  },
  {
    slug: "how-to-prepare-business-cards-for-print",
    seoTitle: "Business Cards for Print: Bleed and Safe Area",
    title: "How to prepare business cards for print: bleed, safe area and file format",
    description: "What bleed and safe area mean, standard card sizes, and how to export a print-ready PDF.",
    tools: ["business-card-designer", "qr-code-generator", "image-cropper"],
    intro: "Printed cards that arrive with a thin white edge, or with text sliced off, usually have a file-preparation problem rather than a printing problem. Three ideas fix almost all of it: trim size, bleed and safe area.",
    sections: [
      { h: "Trim size", p: ["The trim size is the final size of the card after cutting. In the US and Canada the standard is 3.5 by 2 inches. In much of Europe and elsewhere it is 85 by 55 millimetres. The Business Card Designer offers both."] },
      { h: "Bleed: why backgrounds must run past the edge", p: ["Cutting machines are not perfectly exact, so a background that stops exactly at the trim line can leave a white sliver. Bleed is extra artwork beyond the trim line; the common standard is 0.125 inch (about 3 mm) on every side. With bleed on, a 3.5 by 2 inch card becomes a 3.75 by 2.25 inch file."] },
      { h: "Safe area: keep text away from the edge", p: ["Keep names, numbers and logos at least 0.125 inch inside the trim line so a slightly off cut never clips them. The designer shows trim and safe-area guides in the preview only; they are not drawn into your files. Long text is shrunk automatically to stay inside the safe area."] },
      { h: "Export and proof", p: ["Download the print-ready PDF with front and back as separate pages, with TrimBox and BleedBox set so the printer sees the intended cut. This tool exports RGB colour, while many printers print in CMYK, so colours (especially bright blues and greens) can look duller on paper. Ask your printer for a proof, and check any QR code by scanning it from a printed sample."] },
    ],
    faq: [
      ["Do I need bleed?", "For any design with a background colour or image reaching the edge, yes. Most professional printers ask for 0.125 inch."],
      ["Is the export CMYK?", "No, it is RGB. Ask your printer how they convert colours and request a proof."],
      ["Can I put a QR code on the card?", "Yes, the designer can add a QR code of your website to the back; scan a printed proof to check it."],
    ],
  },
  {
    slug: "what-is-a-file-hash",
    seoTitle: "What Is a Hash? MD5 vs SHA-1 vs SHA-256",
    title: "What is a file or text hash, and when should you use MD5, SHA-1 or SHA-256?",
    description: "Plain-English explanation of hashes, how to verify a download, and which algorithms are still safe.",
    tools: ["hash-generator", "password-generator", "file-archiver"],
    intro: "A hash is a short fingerprint of some data. Change one character of the input and the fingerprint changes completely. That makes hashes useful for checking that a file arrived intact, and easy to misuse for things they were never meant for, like storing passwords.",
    sections: [
      { h: "How hashes behave", p: ["The same input always gives the same hash, and you cannot work backwards from the hash to the original data. For example the SHA-256 hash of the three letters 'abc' always begins with ba7816bf. Two different inputs producing the same hash is called a collision."] },
      { h: "Which algorithm?", p: ["SHA-256 and SHA-512 are the sensible defaults today. MD5 and SHA-1 have known collision attacks, so do not use them to prove that a file was not tampered with. They are still fine for catching accidental corruption or as a quick checksum where nobody is attacking you. The Hash Generator shows MD5, SHA-1, SHA-256 and SHA-512 side by side."] },
      { h: "Verifying a download", p: ["Publishers often list a SHA-256 value next to a download. Compute the hash of the text or file you received and compare it character by character with the published value. Only trust the published value if it comes from the publisher's own HTTPS page, not from the same place an attacker could have changed."] },
      { h: "What hashes are not for", p: ["Do not store passwords with a plain fast hash like SHA-256: attackers can test billions of guesses per second. Real password storage uses slow, salted algorithms such as Argon2, scrypt or bcrypt. A hash is also not encryption: it hides nothing you could not guess and cannot be reversed to recover data."] },
    ],
    faq: [
      ["Is my text sent anywhere when I hash it?", "No. Hashes are computed in your browser."],
      ["Is MD5 safe?", "Not against deliberate tampering. It is acceptable for detecting accidental corruption."],
      ["Can a hash be decrypted?", "No. Hashing is one-way; short or common inputs can be guessed, but the hash cannot be reversed."],
    ],
  },
  {
    slug: "csv-vs-json",
    seoTitle: "CSV vs JSON: Convert Without Losing Data",
    title: "CSV vs JSON: how to convert between them without losing data",
    description: "When to use each format and the traps when converting: delimiters, quotes, duplicate columns and spreadsheet formula injection.",
    tools: ["csv-json-converter", "json-formatter", "text-diff-checker"],
    intro: "CSV is flat tables; JSON can nest objects and lists. Converting between them is easy until a comma, quote, empty cell or nested value shows up. Knowing the traps prevents silent data corruption.",
    sections: [
      { h: "When to use which", p: ["Use CSV for rows and columns that people open in a spreadsheet. Use JSON for structured data passed between programs, especially when values contain lists or nested objects. CSV cannot represent nesting directly, so converters must flatten or serialise it."] },
      { h: "Common conversion problems", p: ["Delimiters: some regions use semicolons instead of commas; the converter can detect or let you choose. Quotes: a field containing a comma, quote or line break must be wrapped in quotes with inner quotes doubled. Duplicate or empty headers: the converter renames them (name_2, column_3) and tells you, rather than overwriting data. Rows with different numbers of fields are reported with their row number instead of being silently padded.", "Large IDs: JSON numbers beyond 15 to 16 digits lose precision in JavaScript. Keep long identifiers as text, and watch for the warning."] },
      { h: "Formula injection in spreadsheets", p: ["A cell that starts with =, +, - or @ can be run as a formula when opened in Excel or Sheets. If your data comes from untrusted sources, turn on 'Protect against spreadsheet formulas': affected cells get a leading apostrophe so they open as plain text."] },
      { h: "Excel and encoding", p: ["Excel may show accents wrongly in UTF-8 CSV files unless they start with a byte order mark. The converter can add one for you. Always reopen the converted file and spot-check a few rows, especially ones with quotes, accents, and empty cells."] },
    ],
    faq: [
      ["How big a file can I convert?", "Up to 10 MB per conversion; larger files should be split first."],
      ["What happens to nested JSON?", "By default nested values are written as JSON text in the cell so nothing is lost; you can choose to flatten them into dotted column names."],
      ["Is my data uploaded?", "No. The conversion runs in your browser."],
    ],
  },
];

export const GUIDES = BASE.map((g) => ({ ...g, sections: [...g.sections, ...(EXTRA[g.slug] || [])] }));

export const guideBySlug = (slug) => GUIDES.find((g) => g.slug === slug);

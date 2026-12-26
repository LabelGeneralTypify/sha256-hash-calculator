# SHA256 Hash Calculator

This SHA256 hash calculator hashes text and files inside your browser and compares the result with a published checksum.
It is a small installable web app with no libraries and no server side, so it keeps working without a network.

![SHA256 hash calculator: a file feeding into a grid of 256 bit cells](assets/banner.webp)

```bash
git clone https://github.com/LabelGeneralTypify/sha256-hash-calculator.git
cd sha256-hash-calculator
python3 -m http.server 8000 --bind 127.0.0.1
# open http://localhost:8000
```

## Features

- SHA-256, SHA-384 and SHA-512 side by side, through the [Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest) built into the browser.
- Text input hashed as UTF-8 while you type, or any file picked or dropped on the page.
- Each result in hex and in the `sha256-<base64>` form used by Subresource Integrity.
- A comparison box that accepts a bare hash or a whole checksum line.
- Installable, with every file of the app cached for offline use.

| Algorithm | Digest | Hex characters | SRI base64 characters |
|---|---:|---:|---:|
| SHA-256 | 256 bits | 64 | 44 |
| SHA-384 | 384 bits | 96 | 64 |
| SHA-512 | 512 bits | 128 | 88 |

All three are defined in NIST's [Secure Hash Standard, FIPS 180-4](https://doi.org/10.6028/NIST.FIPS.180-4). For the input `abc` the SHA-256 value is

```text
ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad
```

For what happens to those three bytes on the way to the digest, see [how the SHA-256 algorithm works](https://labelgeneraltypify.github.io/provably-fair-guide/sha256/?utm_source=github&utm_medium=readme&utm_campaign=LabelGeneralTypify).

## Privacy model

Text and files are read and hashed by the page itself. The code has no upload, analytics or third-party script, and it does not write your input to browser storage. The offline cache holds only the app's own files.

The page also carries a Content Security Policy with `connect-src 'none'` and `default-src 'none'`. The browser therefore refuses `fetch`, `XMLHttpRequest` and WebSocket calls from the page's scripts, and loads scripts, styles and images only from the app's own address.

That policy is part of the code you are served. If you open a copy hosted by someone else, you are trusting that host to send the same files. For sensitive input, clone the repository, read the short `app.js` and `hash.js`, and run your own copy. A hash of a password or another guessable string can be brute-forced, so treat it as sensitive too.

## Hash a file

1. Open the app and choose a file, or drop it on the dashed box.
2. Wait for the size in bytes to appear under the box.
3. Copy the value you need.

The browser's `digest()` call takes the whole input at once and has no streaming mode, so the file has to fit in memory. For disk images and other very large files, a command line tool is the safer choice:

```bash
sha256sum file.iso                        # Linux
shasum -a 256 file.iso                    # macOS
```

```powershell
Get-FileHash file.iso -Algorithm SHA256   # Windows PowerShell
```

The guide to [checking a SHA256 checksum on Windows, macOS and Linux](https://labelgeneraltypify.github.io/provably-fair-guide/sha256-checksum/?utm_source=github&utm_medium=readme&utm_campaign=LabelGeneralTypify) goes through those commands.

## Compare hashes

Paste what the publisher gave you into "Expected hash or checksum line". The length tells the app which algorithm to compare.

| Pasted form | Where it comes from |
|---|---|
| `ba7816bf...` in either case, also grouped with spaces or colons | download pages, `Get-FileHash` |
| `ba7816bf...  file.iso` or `ba7816bf... *file.iso` | `sha256sum`, `shasum`, `SHA256SUMS` files |
| `SHA256 (file.iso) = ba7816bf...` | BSD `sha256` |
| `SHA2-256(file.iso)= ba7816bf...` | OpenSSL |
| `sha256:ba7816bf...` | container and package tools |
| `sha256-ungWv48B...` | Subresource Integrity attributes |

You can paste a whole `SHA256SUMS` list. When one of its lines names the file you chose, only that line counts, so another file's hash cannot produce a match. When the hash matches a line with a different name, the app says which name it was.

A match shows that your file has the same bytes as the file that was hashed. It does not show who made it. Take the expected value from the publisher over HTTPS, and check the signature on the checksum file if they provide one.

## Run offline

Service workers and Web Crypto need a [secure context](https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts), which means HTTPS or `localhost`. Double-clicking `index.html` is not enough.

1. Serve the folder with the command at the top, or put it on any static HTTPS host such as GitHub Pages.
2. Open it once and wait for "Saved for offline use."
3. Disconnect, or stop the local server, and reload. The app still hashes.

To install it, use the install icon in the address bar of Chrome or Edge on a computer, or "Add to Home Screen" in Safari on iPhone and iPad. [MDN lists the options for other browsers](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing).

If you change any app file, raise `VERSION` in `sw.js`. Installed copies pick up the new cache once all their open windows have been closed.

## Tests

With Node.js 20 or newer and nothing to install:

```bash
npm test          # 43 tests
npm run example   # digest sizes and the "abc" values
```

34 of the tests hash messages from NIST's SHA-2 example files ([SHA-256](https://csrc.nist.gov/csrc/media/projects/cryptographic-standards-and-guidelines/documents/examples/SHA256.pdf), [SHA-384](https://csrc.nist.gov/csrc/media/projects/cryptographic-standards-and-guidelines/documents/examples/SHA384.pdf), [SHA-512](https://csrc.nist.gov/csrc/media/projects/cryptographic-standards-and-guidelines/documents/examples/SHA512.pdf) and the [additional set](https://csrc.nist.gov/csrc/media/projects/cryptographic-standards-and-guidelines/documents/examples/SHA2_Additional.pdf)), up to one million bytes each. The rest cover the checksum formats, the offline file list and the page policy.

| File | What it does |
|---|---|
| `index.html`, `style.css`, `app.js` | the interface |
| `hash.js` | digests, parsing and comparison, shared with the tests |
| `sw.js`, `manifest.webmanifest`, `icons/` | offline cache and installation |
| `vectors/nist-sha2.json` | NIST messages and expected digests |

## FAQ

### Is a SHA256 hash calculator the same as encryption?

No. Encryption can be undone with a key. A hash has no key and no reverse operation, and the same input always gives the same digest.

### Why is my hash different from the one in my terminal?

`echo abc` adds a newline, so it hashes four bytes and returns a value starting `edeaaff3`. Use `printf '%s' abc | shasum -a 256` to hash three. Line breaks typed in the text box are hashed as a single LF, so a Windows file with CRLF endings will differ from the same text pasted here. Choose the file itself in that case.

### Does the calculator work without internet?

Yes, after the first successful load from `localhost` or HTTPS. Hashing is done by the browser, and the app's files come from its cache.

### Which algorithm should I use for a checksum?

The one the publisher used. A SHA-512 value cannot be checked against a SHA-256 digest, and the app shows all three so you don't have to pick in advance.

*Updated 25 December 2026. MIT License.*

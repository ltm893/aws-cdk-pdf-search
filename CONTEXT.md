# CONTEXT.md — aws-cdk-pdf-search
# Last updated: 2027-01-01

## What this repo is
Standalone add-on for aws-cdk-cognito-s3-base.
OCR scanned PDFs in an existing S3 bucket (Amazon Textract) and expose a Cognito-protected search API.
Consumed by the website. A personal fork can add the Ancestry panel.

## Part of the add-on family
| Repo | Description |
|------|-------------|
| `aws-cdk-cognito-s3-base` | Base: Cognito + S3 |
| `aws-cdk-dropbox` | Private file manager |
| `aws-cdk-calendar` | Calendar CRUD |
| `aws-cdk-pdf-search` | OCR PDF search — **this repo** |
| `amplify-web-app` | Generic forkable web frontend |
| `dliv-web` | Personal dliv.com frontend |

## What this stack owns
- API Gateway (`{id}-pdf-search-api`)
- Cognito App Client on your existing User Pool
- DynamoDB index table (`{id}-pdf-search-index`)
- Lambda: **startOcr** — StartDocumentTextDetection
- Lambda: **indexOcr** — write page text, Haiku description, word counts
- Lambda: **unindex** — Object Deleted → drop DOC/PAGE/JOB rows
- Lambda: **searchApi** — GET /search, GET /documents, GET /suggest
- Lambda: **uploadApi** — POST /uploads*, POST/GET /extracts
- S3 extracts bucket (`extractsBucket` in `config.ts`, retained; each object expires after 7 days). Omitted name defaults to `{id}-ancestry-extracts`.
- SNS topic + EventBridge rule for new PDFs

## What this stack imports (never creates or deletes)
- Cognito User Pool — from `config.ts`
- S3 docs bucket — from `config.ts` (CORS is updated for GET/HEAD/PUT/POST). `deploy.sh` creates `{id}-pdf-docs` when that bucket is missing. The stack imports it and does not delete it. Dropbox lists `{id}-private`.

## What this stack creates and retains
- S3 extracts bucket from `extractsBucket` — page extracts from the website viewer, deleted 7 days after upload. `describePrompt` is the Bedrock sentence for the stored description.

## Personal deployment (dliv.com)
- Stack: `PdfSearchStack-pdfsearch893`
- User Pool: same pool as aws-cdk-dropbox
- Docs bucket: `{id}-pdf-docs` (for example `BOX001/file.pdf`)

## Deploy
```bash
cd backend
cp bin/config.example.ts bin/config.ts
# set userPoolId. docsBucket defaults to {id}-pdf-docs
# set extractsBucket and describePrompt
# id comes from the sibling aws-cdk-cognito-s3-base/base/bin/config.ts
./scripts/deploy.sh
./scripts/ingest.sh /path/to/pdf-folders
./scripts/verify.sh --email you@example.com --password 'yourpassword'
```

Writes `pdf_search_outputs.json` at repo root (gitignored).

## API routes (Cognito)
| Method | Path | Description |
|--------|------|-------------|
| GET | /search | List indexed documents (includes `description`) |
| GET | /search?q= | Full-text search with snippets |
| GET | /suggest?q= | Top 10 frequent terms matching the prefix |
| GET | /documents?key= | Presigned download URL (1 hour) |
| POST | /uploads | Start multipart PDF ingest (`key`, `contentType`) |
| POST | /uploads/parts | Presigned UploadPart URLs (`key`, `uploadId`, `partNumber` or `partNumbers`) |
| POST | /uploads/complete | Finish multipart ingest (`key`, `uploadId`, `parts`) |
| POST | /uploads/abort | Abort multipart ingest |
| POST | /extracts | Presigned PUT for a page extract plus a 7-day GET URL (`sourceKey`, `page`, `contentType`). The object is deleted 7 days after upload |
| GET | /extracts | List saved extract pages |
| GET | /extracts?key= | Presigned GET for the time the extract has left. After 7 days the object is deleted and the route returns 404 |
| DELETE | /extracts?key= | Delete one extract page |

## Structure
```
aws-cdk-pdf-search/
├── backend/
│   ├── bin/app.ts
│   ├── bin/config.ts            ← gitignored
│   ├── bin/config.example.ts
│   ├── lib/pdf-search-stack.ts
│   ├── lambda/startOcr/
│   ├── lambda/indexOcr/
│   ├── lambda/unindex/
│   ├── lambda/searchApi/
│   ├── lambda/uploadApi/
│   └── scripts/deploy.sh ingest.sh verify.sh index-status.sh backfill-describe.sh
├── pdf_search_outputs.json      ← gitignored
├── pdf_search_outputs.example.json
├── CONTEXT.md
└── README.md
```

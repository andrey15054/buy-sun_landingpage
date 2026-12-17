# BUY SUN server

Accepts the three forms of buysun.kz (“Оставьте заявку”, the phone form at the
bottom, the candidate anketa), stores every lead in Postgres (anketa PDF and
photos on disk) and passes it to amoCRM and to the work email. Managers open
and correct anketas in the cabinet at `/admin/`; each amoCRM deal links there.

An anketa has five photos: the selfie (the round photo on the first page of the
PDF), the full body and three more (`additional`, `additional2`, `additional3`);
those four are on the second page, two by two. Phone, email and Instagram are
kept for managers only and are never printed in the PDF.

The lead is stored **before** anything is sent: if amoCRM or email are down,
nothing is lost. The outcome of each delivery is kept in `leads.amo_status`,
`leads.email_status` and `leads.drive_status` (`sent`, `failed` with the reason in `*_error`,
`skipped` when the integration is not configured).

## Local development

```bash
cd server
docker compose -f docker-compose.dev.yml -p buysun-dev up -d   # Postgres 17 on 127.0.0.1:5433
cp .env.example .env
npm install
npx prisma migrate deploy && npx prisma generate
npm run dev                                                      # API on 127.0.0.1:3001
```

In another terminal `npm run dev` in the repository root starts the site;
Vite forwards `/api` to the server.

`npm test` runs the tests against a separate `buysun_test` database in the same
Postgres, with a fake Bitrix24 and a fake mail server.

## API

| Request | Body |
|---|---|
| `POST /api/leads/quick` | `{ name, phone, consent: true, utm? }` |
| `POST /api/leads/callback` | `{ phone, consent: true, utm? }` |
| `POST /api/leads/anketa` | `{ answers, consent: true, utm?, files: { pdf, selfie?, full_body?, additional? } }`, files as `data:` URLs (PDF ≤ 8 MB, JPEG ≤ 4 MB); answers `{ ok, share }`, the secret part of the anketa link |
| `GET /api/a/:share` | The anketa link: its current PDF in the browser, without the cabinet; not indexed, not cached, 120 tries per 15 minutes per IP |
| `GET /api/health` | `{ status: "ok" }` when the database answers |

Manager cabinet (`/admin/` on the site), all under `/api/admin`, session in an
httpOnly cookie, every change needs the `X-Requested-With: buysun-admin` header:

| Request | What |
|---|---|
| `POST /login`, `/password`, `/logout`, `GET /me` | Logging in: email and password; on the first login a new password instead of the temporary one |
| `GET /leads?q=&type=&page=` | List and search by name, phone, email or number |
| `GET /leads/:id`, `GET /leads/:id/files/:fileId` | One lead with files, Bitrix24 link and change history; a stored file |
| `PUT /leads/:id` | Save an edited anketa: answers, the new PDF (built in the browser), replaced photos |
| `POST /leads/:id/share-link` | A new anketa link; the old one stops opening |
| `GET /managers`, `POST /managers`, `POST /managers/:id/reset`, `POST /managers/:id/disable` / `enable` | The «Менеджеры» page: who can log in, add one (a temporary password shown once), a new temporary password for a forgotten one (that manager's sessions end), close or open access; never for oneself |
| `GET /google`, `GET /google/connect`, `GET /google/callback`, `DELETE /google` | Google Drive: status, off to Google's consent page, back from it (tied by a one-time state, no cookie), disconnect |

Security of the cabinet: email and password (the code from a phone app was
removed on 2026-11-26 at the owner's request: it could not be set up); passwords
of at least 10 characters; 5 wrong passwords lock the account for 15 minutes;
sessions end after 2 idle hours or 12 hours; passwords are scrypt hashes;
every edit is recorded with who and what. Anketa files are only given to a
logged-in manager, except the anketa PDF behind its link: whoever has the
link (32 random characters) sees the PDF, as the candidate and the managers
mean to share it in Direct or WhatsApp.

Spam protection: hidden `website` field (bots get a fake “ok”), 10 forms per
15 minutes per IP, forms from other sites refused by `Origin`, strict
validation, and the real file type of every upload is checked.

## Managers

```bash
node scripts/manager.js add anna@buysun.kz "Анна Ли"   # prints a temporary password
node scripts/manager.js reset anna@buysun.kz           # lost phone or password
node scripts/manager.js disable anna@buysun.kz         # left the company
node scripts/manager.js list
```

On the first login the cabinet asks for a new password. On the server use
`sudo -u buysun /opt/buysun/current/deploy/manager.sh` with the same arguments.

## Settings (.env)

See `.env.example`. In production `FRONTEND_URL=https://buysun.kz` is required.

**amoCRM.** `AMO_URL` (the account address, `https://<name>.amocrm.ru`) and
`AMO_TOKEN`, a long-lived token: in amoCRM, as an administrator, Настройки →
Интеграции → «Создать интеграцию» (private, access «Доступ к данным
аккаунта» and «Доступ к файлам»), then in the integration «Ключи и доступы» →
«Долгосрочный токен», with the longest expiry. Keep it secret; it is never
logged. `sudo -u buysun /opt/buysun/current/deploy/amo.sh` (locally
`node scripts/amo.js`) checks the connection and lists pipelines, stages and
users for the optional `AMO_PIPELINE_ID`, `AMO_STATUS_ID` (without them: the
first stage of the main pipeline) and `AMO_RESPONSIBLE_USER_ID`. With
`AMO_UNSORTED=true` deals come as form requests into «Неразобранное» (set
`AMO_STATUS_ID` to that stage of the pipeline); a manager accepts them there,
the note and files are already attached.

Only the short forms (requests and callbacks) go to amoCRM. Anketas do not
(`amo_status = skipped`): they reach the agency by the candidate's WhatsApp
message and stay in the cabinet. Each form becomes a deal tagged `buysun.kz`
and the form name, with a contact (phone, email, name). If a contact with this
phone already exists (last ten digits), the deal is linked to it and the note
says so. All answers and the advertising tags go to a note. A failed step is retried
every 10 minutes for a day without making a second deal or note
(`amo_lead_id`, `amo_note_id`). Leads stored before amoCRM was added are not
sent there (`amo_status = skipped`). A token that expired or was revoked shows
as «Не дошла в amoCRM … HTTP 401» in the cabinet.

**Bitrix24** (no longer used, kept for a return). In Bitrix24: Applications → Developer resources → Other →
Incoming webhook, scope **CRM**. Put the URL into `BITRIX_WEBHOOK_URL`; keep it
secret. Each form creates a lead (source “Веб-сайт”, utm fields filled), with
all answers in the comment and a warning when the phone already exists in
leads or contacts. The anketa PDF and photos are attached to the lead’s
timeline. The Essentials plan has no REST API: there, leave the URL empty and
leads arrive by email only.

**Email.** `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `LEADS_EMAIL_TO`. Every lead
is emailed with the anketa PDF and photos attached.

**Google Drive.** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (an OAuth client,
see `deploy/README.md`). A manager then connects the agency's Google account
once in the cabinet («Google Диск» at the top). Each anketa becomes a folder
«Имя — дата — анкета №N» with the PDF and photos inside «BUY SUN — анкеты с
сайта»; an edit in the cabinet updates the same files; a folder deleted in
Drive by hand is made again. The scope is `drive.file`: the site sees only the
files it made. On connecting, every anketa already stored is copied.

**Claude.** `ANTHROPIC_API_KEY` (console.anthropic.com → API keys; billed
by usage), optional `CLAUDE_MODEL` (default `claude-opus-5-5`). On an anketa
page in the cabinet a manager writes what to fix («переведи на английский»,
«найди ошибки»); `POST /api/admin/leads/:id/claude` sends the anketa fields
without phone, email and Instagram to Claude and returns suggested field
changes. Nothing is saved until the manager applies them and saves the anketa.
30 requests per manager per 10 minutes. Without the key the cabinet shows
«Claude не подключён».
The same key translates the anketa form: right before the PDF is made, the
form sends free-text answers typed in Latin letters («oficiant», «kolledzh»)
to `POST /api/translate` (10 per address per 15 minutes) and puts the English
back. Names, contacts and the manager are not sent. Without the key, or if
Claude fails, the anketa goes as typed. The form itself does not accept
Cyrillic letters.

**Retention.** `RETENTION_DAYS=365` deletes leads and their files older than a
year, once a day. Empty keeps everything; the period is the client’s decision
(personal data).

## Backups

`scripts/backup.sh` dumps the database into `BACKUP_DIR/<date>/` with an
`uploads/` folder of the anketa files and keeps `BACKUP_KEEP_DAYS` days. Each
night looks like a full copy, but unchanged files are hard links to the night
before, so every file takes disk space once (14 full copies would fill a small
server after a few hundred anketas). Needs `rsync`.

With `BACKUP_REMOTE` (an rclone **crypt** remote: the copies hold personal data)
the off-site storage gets `db/<date>/` every night, `uploads/` with only the new
files sent, and `uploads-removed/<date>/` with files deleted or replaced that
night, kept `BACKUP_KEEP_DAYS` days. To restore an older night from there, take
`db/<date>` plus `uploads/` plus everything in `uploads-removed/` newer than
that date.

```cron
30 3 * * * /opt/buysun/server/scripts/backup.sh >> /var/log/buysun-backup.log 2>&1
```

`scripts/restore-test.sh` restores the latest backup into a temporary database
and folder and checks that every lead and file came back (`--remote` tests the
latest off-site copy). Run it after setting up backups and then every few
months. `scripts/restore.sh <folder>` restores for real and asks before
replacing live data.

`pg_dump` must have the same major version as the Postgres server; the scripts
stop with a clear message otherwise.

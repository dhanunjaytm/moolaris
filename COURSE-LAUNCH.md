# Course registration and video preview launch checklist

The Training page offers one course-specific intake form. On GitHub Pages, the PHP route does not run; registration leaves the course-specific WhatsApp fallback visible and never claims a submission was saved. The Contact form still only prepares email and WhatsApp drafts. Comics, brochures, and the general Contact page are unchanged.

## Set up the live intake (not active in this draft)

1. Verify that the selected hosting plan supports PHP 8.1 or newer, PDO_SQLITE, access to PHP environment configuration, and a private directory outside the site's document root. Confirm that authorized MOOLARIS staff have SSH/hosting file access to retrieve enquiries. Do not use a public spreadsheet, repository, or directory for the database.
2. Configure the live site to use a single HTTPS host, either `https://moolaris.com` or `https://www.moolaris.com`. Redirect the other spelling to it. Preserve unrelated DNS records (including Google Workspace mail). Configure PHP with:
   - `MOOLARIS_INTAKE_DIRECTORY`: absolute path to a private directory owned by the PHP process, permission 0700, outside every publicly served site path.
   - `MOOLARIS_INTAKE_ORIGIN`: exactly the chosen HTTPS origin above, no trailing slash.
   - `MOOLARIS_INTAKE_RATE_SECRET`: cryptographically random value of at least 32 characters (for example generate 32 random bytes encoded as hex). Store only in private hosting configuration, never in this repository.
   - Do not set those variables until a person is responsible for checking incoming enquiries. For a pre-launch test, limit access to authorized staff using the host's staging/access controls. Ensure PHP errors are logged privately and not displayed.
3. Confirm that visiting `/api/course-interest.php` on the chosen origin reports availability and that the public page displays the form. From Training, select each course CTA and verify its exact option is selected. Submit one synthetic test using an owner-controlled email. Expect a reference, and verify the corresponding private database row. Verify invalid and consent-free submissions are not stored, and requests over the per-client limit are refused; verify the export below. Remove the synthetic row and test export before the site opens. Check the workflow on an actual phone.
4. The endpoint stores the minimum contact fields and never sends marketing or confirms a seat. Team members must respond manually and should consolidate repeats from the same email for the same course. Review the privacy wording and retention policy before enabling capture. A visitor can request deletion at info@moolaris.com.

## Owner-only retrieval and retention

Use SSH or a private hosting control panel, signed in as an authorized operator. Never put an export under the web root. A shell example (run with the `sqlite3` client installed; replace the path):

```sh
umask 077
db='/absolute/private/path/course-intake.sqlite3'
sqlite3 -readonly -header -csv "$db"   "SELECT reference, course, CASE WHEN substr(name,1,1) IN ('=','+','-','@') THEN char(39)||name ELSE name END AS name, CASE WHEN substr(email,1,1) IN ('=','+','-','@') THEN char(39)||email ELSE email END AS email, datetime(created_at,'unixepoch') AS received_utc FROM course_enquiries ORDER BY created_at DESC;"   > '/absolute/private/path/course-enquiries.csv'
```

Transfer the CSV over the host's authenticated private file access, keep it in restricted storage, and remove exports when no longer needed. If SSH or the SQLite CLI is unavailable, download the private database through the authenticated hosting file manager for an authorized operator to open locally; verify this route before launch. The application prunes enquiries older than 90 days and one-hour anti-abuse records on valid incoming requests; schedule a private hosting maintenance job after launch to prune during periods without requests, or remove stale entries manually. Do not make a public admin/export URL.

## Attach a verified video

1. Put the supplied, reviewed MP4 and its caption VTT under `media/course-demos/`. Use simple lowercase alphanumeric/hyphen filenames.
2. Add their relative paths, caption language and label to the matching key in the `videos` object in `course-intake.js`: `embedded-systems`, `advanced-embedded`, `pcb-design`, `iot-esp32` or `aiot`. The corresponding player appears immediately beside the course enquiry CTA. Blank slots do not render. Prefer externally hosted delivery with a suitable embed if media size exceeds your site's hosting allowance; that needs a separate reviewed change.
3. Verify both direct asset URLs, playback, captions and phone layout. Keep the AI-generated illustration label visible and don’t present the clip as proof of equipment, facilities, or measured experimental results. Do not autoplay.

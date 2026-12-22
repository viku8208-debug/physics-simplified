# Resend email setup

The website uses Resend in two places:

- **Supabase Auth SMTP** for account verification and password-reset emails.
- **Supabase Edge Function `psb-email-notifications`** for optional study-update emails to students who enable Email Notifications in their account.

The sender display name is **Physics By Suraj Bhardwaj**. Never put the Resend API key in browser code, GitHub, or a chat message.

## 1. Verify the sending domain in Resend

1. Sign in to Resend and open **Domains**.
2. Add `physicsbysurajbhardwaj.in` (or a dedicated mail subdomain if you prefer separate sending reputation).
3. Copy the exact DNS records Resend shows for that domain into the domain's DNS provider.
4. Wait until Resend marks the domain as verified. Do not guess or reuse DNS record values from another domain.
5. Create a **Sending access** API key, preferably restricted to the verified domain.

For the current Edge Function default sender, verify the root domain and use:

`Physics By Suraj Bhardwaj <updates@physicsbysurajbhardwaj.in>`

The address is a sender identity; Resend does not create a Gmail inbox for it. Configure a real mailbox or forwarding rule separately if replies need to be received.

## 2. Add the Edge Function secret

In the Supabase Dashboard for project `fsycevlscitytqnoetvw`:

1. Open **Edge Functions → Secrets**.
2. Add `RESEND_API_KEY` with the API key created in Resend.
3. Optional: add `PSB_EMAIL_FROM` if you want a different verified sender, for example `Physics By Suraj Bhardwaj <updates@physicsbysurajbhardwaj.in>`.

Do not commit these values. Supabase Edge Functions read them server-side; the email sender key is not required in the website's Vite environment.

## 3. Configure Supabase Auth SMTP

In **Authentication → Settings → SMTP Settings**, enable custom SMTP and enter:

| Setting | Value |
|---|---|
| Sender name | `Physics By Suraj Bhardwaj` |
| Sender email | `accounts@physicsbysurajbhardwaj.in` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | The Resend API key |

Use an address on the verified domain. Keep the sender name exactly **Physics By Suraj Bhardwaj**. Save the settings and send a test confirmation/reset email to an address you control.

For stronger separation of authentication traffic from study updates, verify separate Resend subdomains (for example, `auth.physicsbysurajbhardwaj.in` and `updates.physicsbysurajbhardwaj.in`) and set the corresponding sender addresses. If you do that, update `PSB_EMAIL_FROM` to the verified updates address before sending real notifications.

## 4. Test study-update emails

1. Sign in to the website.
2. Open **My Account → Email Notifications** and enable Email Updates.
3. Publish a new post or a new note/video/resource, or publish a quiz.
4. Check the recipient Gmail inbox and spam folder.

Only email addresses with confirmed Supabase accounts and an explicit enabled preference are eligible. Existing accounts stay opted out until they enable the setting. Users can turn email updates off from the same account page.

The notification function validates the signed-in teacher, verifies that the referenced item is published, and builds email content from the database rather than trusting content supplied by the browser.

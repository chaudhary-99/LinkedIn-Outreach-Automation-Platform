const { ScheduledEmail, User } = require('../models');
const {
    createTransporter,
    generateSignatureHTML,
    generatePlainTextSignature,
    updateProfileEmailStats
} = require('../controllers/emailController');

const DEFAULT_INTERVAL_MS = parseInt(process.env.SCHEDULER_INTERVAL_MS || '20000', 10);
const BATCH_SIZE = parseInt(process.env.SCHEDULER_BATCH_SIZE || '10', 10);
const MAX_ATTEMPTS = parseInt(process.env.SCHEDULER_MAX_ATTEMPTS || '3', 10);

async function claimNextDueJob(now) {
    return ScheduledEmail.findOneAndUpdate(
        {
            status: 'pending',
            scheduledAt: { $lte: now }
        },
        {
            $set: { status: 'processing', lastAttemptAt: now },
            $inc: { attempts: 1 }
        },
        {
            sort: { scheduledAt: 1 },
            new: true
        }
    );
}

async function sendScheduledEmail(job) {
    const username = job.username;
    const recipient = { name: job.recipientName || 'Professional', email: job.recipientEmail };
    try {
        const user = await User.findOne({ username });
        if (!user) {
            throw new Error('User not found for scheduled email');
        }
        if (!user.senderEmail || !user.senderPassword) {
            throw new Error('Sender credentials missing for user');
        }

        const transporter = createTransporter(user.senderEmail, user.senderPassword);

        const emailData = {
            senderName: user.fullName,
            senderDepartment: user.senderDepartment,
            senderInstitution: user.senderInstitution,
            linkedinProfile: user.linkedinProfile || '',
            githubProfile: user.githubProfile || '',
            facebookProfile: user.facebookProfile || '',
            logoImage: user.logoImage || ''
        };

        const signatureHTML = generateSignatureHTML(emailData);
        const plainTextSignature = generatePlainTextSignature(emailData);

        const tokenNameRegex = /\{\{\s*name\s*\}\}/gi;
        const subject = (job.subject || '').replace(tokenNameRegex, recipient.name || 'Professional');
        const substitutedBody = (job.body || '').replace(tokenNameRegex, recipient.name || 'Professional');

        const formattedEmailBody = substitutedBody.replace(/\n/g, '<br>');
        const htmlBody = `
          <html>
            <body>
              ${formattedEmailBody}
              ${job.includeSignature !== false ? `<br><br>${signatureHTML}` : ''}
            </body>
          </html>
        `;
        const plainTextBody = job.includeSignature !== false 
          ? `${substitutedBody}\n\n \n${plainTextSignature}`
          : substitutedBody;

        await transporter.sendMail({
            from: user.senderEmail,
            to: recipient.email,
            subject,
            text: plainTextBody,
            html: htmlBody
        });

        // Update recipient profile stats
        await updateProfileEmailStats(username, recipient, subject, new Date());

        await ScheduledEmail.findByIdAndUpdate(job._id, {
            $set: { status: 'sent', lastError: '' }
        });

        return { ok: true };
    } catch (err) {
        const willRetry = job.attempts < MAX_ATTEMPTS;
        await ScheduledEmail.findByIdAndUpdate(job._id, {
            $set: {
                status: willRetry ? 'pending' : 'failed',
                lastError: err.message
            }
        });
        return { ok: false, error: err.message };
    }
}

async function processDueEmailsOnce() {
    const now = new Date();
    let processed = 0;
    for (let i = 0; i < BATCH_SIZE; i++) {
        const job = await claimNextDueJob(now);
        if (!job) break;
        await sendScheduledEmail(job);
        processed += 1;
    }
    return processed;
}

function startEmailScheduler() {
    const intervalMs = DEFAULT_INTERVAL_MS;
    console.log(`📅 Email scheduler started. Interval: ${intervalMs}ms, batch size: ${BATCH_SIZE}`);
    const timer = setInterval(async () => {
        try {
            const count = await processDueEmailsOnce();
            if (count > 0) {
                console.log(`📧 Scheduled dispatcher processed ${count} email(s) at ${new Date().toISOString()}`);
            }
        } catch (e) {
            console.error('Scheduler run error:', e.message);
        }
    }, intervalMs);

    // Return a stop handle for graceful shutdown
    return () => clearInterval(timer);
}

module.exports = { startEmailScheduler };



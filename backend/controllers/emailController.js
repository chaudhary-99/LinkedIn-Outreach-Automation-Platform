const nodemailer = require('nodemailer');
const { User, Profile } = require('../models');

// Create transporter for Gmail - FIXED: using createTransport instead of createTransporter
const createTransporter = (senderEmail, senderPassword) => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: senderEmail,
      pass: senderPassword
    }
  });
};

// Generate HTML signature
const generateSignatureHTML = (emailData) => {
  let signatureHTML = `
    <table style="width: auto; border: none;">
      <tr>
        <td style="vertical-align: top; text-align: right; padding-right: 15px;">
          <img src="${emailData.logoImage || 'https://via.placeholder.com/85'}" alt="${emailData.senderInstitution} Logo" style="width: 85px;">
        </td>
        <td style="vertical-align: top; text-align: left;">
          <strong>${emailData.senderName}</strong><br>
          ${emailData.senderDepartment}<br>
          ${emailData.senderInstitution}<br>
  `;

  // Add social links if provided
  if (emailData.linkedinProfile || emailData.githubProfile || emailData.facebookProfile) {
    signatureHTML += '<div style="margin-top: 10px;">';
    
    if (emailData.linkedinProfile) {
      signatureHTML += `
        <a href="${emailData.linkedinProfile}">
          <img src="https://cdn-icons-png.flaticon.com/512/174/174857.png" alt="LinkedIn" style="width: 20px; margin-right: 7px;">
        </a>
      `;
    }
    
    if (emailData.githubProfile) {
      signatureHTML += `
        <a href="${emailData.githubProfile}">
          <img src="https://cdn-icons-png.flaticon.com/512/25/25231.png" alt="GitHub" style="width: 20px; margin-right: 7px;">
        </a>
      `;
    }
    
    if (emailData.facebookProfile) {
      signatureHTML += `
        <a href="${emailData.facebookProfile}">
          <img src="https://cdn-icons-png.flaticon.com/512/733/733547.png" alt="Facebook" style="width: 20px;">
        </a>
      `;
    }
    
    signatureHTML += '</div>';
  }

  signatureHTML += `
        </td>
      </tr>
    </table>
  `;

  return signatureHTML;
};

// Generate plain text signature
const generatePlainTextSignature = (emailData) => {
  let plainTextSignature = `
${emailData.senderName}
${emailData.senderDepartment}
${emailData.senderInstitution}
`;

  if (emailData.linkedinProfile || emailData.githubProfile || emailData.facebookProfile) {
    plainTextSignature += "\nSocial Profiles:\n";
    if (emailData.linkedinProfile) {
      plainTextSignature += `LinkedIn: ${emailData.linkedinProfile}\n`;
    }
    if (emailData.githubProfile) {
      plainTextSignature += `GitHub: ${emailData.githubProfile}\n`;
    }
    if (emailData.facebookProfile) {
      plainTextSignature += `Facebook: ${emailData.facebookProfile}\n`;
    }
  }

  return plainTextSignature;
};

// Update email stats on recipient profile for this username
async function updateProfileEmailStats(username, recipient, subject, sentAt) {
  try {
    let profile = null;
    if (recipient.profileId) {
      profile = await Profile.findById(recipient.profileId);
      if (profile && profile.username !== username) {
        profile = null;
      }
    }
    if (!profile && recipient.email) {
      profile = await Profile.findOne({ username, email: recipient.email });
    }
    if (!profile) {
      return { updated: false, reason: 'profile_not_found' };
    }

    profile.emailSentCount = (profile.emailSentCount || 0) + 1;
    const when = sentAt || new Date();
    profile.lastEmailSentAt = when;
    profile.emailHistory = profile.emailHistory || [];
    profile.emailHistory.push({ sentAt: when, subject: subject || '' });
    await profile.save();
    return { updated: true, profileId: profile._id };
  } catch (e) {
    return { updated: false, reason: 'update_failed', error: e.message };
  }
}

const { ScheduledEmail } = require('../models');

// Send emails (bulk or single) with optional scheduling
const sendBulkEmails = async (req, res) => {
  try {
    let { recipients, emailSubject, emailBody, scheduleAt, includeSignature = true } = req.body;

    // Normalize single-recipient payloads into recipients[]
    if ((!recipients || !Array.isArray(recipients) || recipients.length === 0) && (req.body.receiverEmail || req.body.receiverName)) {
      recipients = [{ name: req.body.receiverName, email: req.body.receiverEmail, scheduleAt }];
    }

    // Get authenticated user
    const username = req.userjwt?.username;
    if (!username) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const user = await User.findOne({ username });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Validate required fields
    if (!user.senderEmail || !user.senderPassword || !recipients || !Array.isArray(recipients) || !emailSubject || !emailBody) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields or invalid recipients format. Ensure personal email info is saved in your profile.'
      });
    }

    if (recipients.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Recipients list cannot be empty'
      });
    }

    const emailData = {
      senderName: user.fullName,
      senderDepartment: user.senderDepartment,
      senderInstitution: user.senderInstitution,
      linkedinProfile: user.linkedinProfile || '',
      githubProfile: user.githubProfile || '',
      facebookProfile: user.facebookProfile || '',
      logoImage: user.logoImage || ''
    };

    // Create transporter for immediate sends only
    const transporter = createTransporter(user.senderEmail, user.senderPassword);

    // Generate signatures
    const signatureHTML = generateSignatureHTML(emailData);
    const plainTextSignature = generatePlainTextSignature(emailData);

    const results = { successful: [], failed: [], scheduled: [] };

    // Utility to actually send and log for one recipient
    const sendNow = async (recipient) => {
      // Replace dynamic placeholders in the body (e.g., {{name}})
      const tokenNameRegex = /\{\{\s*name\s*\}\}/gi;
      const hasNamePlaceholder = tokenNameRegex.test(emailBody || '');

      // Build body with token substitution
      const substitutedBody = (emailBody || '').replace(
        tokenNameRegex,
        (recipient.name || 'Professional')
      );

      // Do not auto-add any greeting; only use what the user wrote
      const personalizedBody = substitutedBody;

      // Prepare subject with token substitution
      const tokenNameRegexLocal = /\{\{\s*name\s*\}\}/gi;
      const substitutedSubject = (emailSubject || '').replace(
        tokenNameRegexLocal,
        (recipient.name || 'Professional')
      );

      // Prepare HTML body
      const formattedEmailBody = personalizedBody.replace(/\n/g, '<br>');
      const htmlBody = `
        <html>
          <body>
            ${formattedEmailBody}
            ${includeSignature ? `<br><br>${signatureHTML}` : ''}
          </body>
        </html>
      `;

      // Prepare plain text body
      const plainTextBody = includeSignature 
        ? `${personalizedBody}\n\n \n${plainTextSignature}`
        : personalizedBody;

      // Mail options
      const mailOptions = {
        from: user.senderEmail,
        to: recipient.email,
        subject: substitutedSubject,
        text: plainTextBody,
        html: htmlBody
      };

      await transporter.sendMail(mailOptions);

      // Log stats to profile (if exists for this username)
      const statResult = await updateProfileEmailStats(username, recipient, emailSubject);

      results.successful.push({
        name: recipient.name || 'Unknown',
        email: recipient.email,
        profileUpdated: statResult.updated,
        profileId: statResult.profileId || null
      });
    };

    // Send emails to each recipient
    for (const recipient of recipients) {
      try {
        if (!recipient.email) {
          results.failed.push({
            recipient: recipient.name || 'Unknown',
            error: 'Email address is required'
          });
          continue;
        }

        // Determine schedule time (recipient-level overrides global)
        const targetSchedule = recipient.scheduleAt || scheduleAt;
        if (targetSchedule) {
          const when = new Date(targetSchedule);
          if (isNaN(when.getTime())) {
            results.failed.push({ recipient: recipient.email, error: 'Invalid scheduleAt date' });
            continue;
          }
          const delayMs = when.getTime() - Date.now();
          if (delayMs <= 0) {
            await sendNow(recipient);
          } else {
            // Persist to DB for reliable backend scheduling
            await ScheduledEmail.create({
              username,
              recipientName: recipient.name || 'Professional',
              recipientEmail: recipient.email,
              subject: emailSubject,
              body: emailBody,
              scheduledAt: when,
              includeSignature,
              status: 'pending'
            });
            results.scheduled.push({ name: recipient.name || 'Unknown', email: recipient.email, scheduleAt: when.toISOString() });
          }
        } else {
          await sendNow(recipient);
          console.log(`Email sent successfully to ${recipient.name || ''} at ${recipient.email}!`);
        }

      } catch (error) {
        console.error(`Error sending email to ${recipient.email}:`, error);
        results.failed.push({
          recipient: recipient.name || recipient.email,
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      message: `Email process completed. ${results.successful.length} sent now, ${results.scheduled.length} scheduled, ${results.failed.length} failed.`,
      results
    });

  } catch (error) {
    console.error('Error in bulk email sending:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send bulk emails',
      error: error.message
    });
  }
};

module.exports = {
  sendBulkEmails,
  // Export helpers for scheduler reuse
  createTransporter,
  generateSignatureHTML,
  generatePlainTextSignature,
  updateProfileEmailStats
};

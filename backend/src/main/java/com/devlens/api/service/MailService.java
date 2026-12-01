package com.devlens.api.service;

import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;

import java.nio.charset.StandardCharsets;

@Service
@RequiredArgsConstructor
@Slf4j
public class MailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String fromEmail;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Value("${app.mail.from:}")
    private String configuredFromAddress;

    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    /**
     * Returns true only if mail is properly configured (not placeholder).
     * Supports both Gmail SMTP (email username) and Resend SMTP (username "resend").
     */
    private boolean isMailConfigured() {
        if (fromEmail == null
                || fromEmail.isBlank()
                || fromEmail.equals("your_email@gmail.com")
                || fromEmail.equals("hello@devlens.com")) {
            return false;
        }
        boolean usesEmailUsername = fromEmail.contains("@");
        boolean usesResendUsername = "resend".equalsIgnoreCase(fromEmail.trim());
        if (!usesEmailUsername && !usesResendUsername) {
            return false;
        }
        return mailPassword != null
                && !mailPassword.isBlank()
                && !mailPassword.equals("your_app_password")
                && !mailPassword.equals("mock_resend_key")
                && !mailPassword.contains("YOUR_16_DIGIT");
    }

    private String resolveFromAddress() {
        if (configuredFromAddress != null && !configuredFromAddress.isBlank() && configuredFromAddress.contains("@")) {
            return configuredFromAddress.trim();
        }
        if (fromEmail != null && fromEmail.contains("@")) {
            return fromEmail.trim();
        }
        return "no-reply@preplens.ai";
    }

    private static final String SENDER_DISPLAY_NAME = "PrepLens Learn";

    private void sendPlainTextEmail(String to, String subject, String body, String logLabel, boolean propagateFailure) {
        sendEmail(to, subject, body, null, logLabel, propagateFailure);
    }

    private void sendEmail(
            String to,
            String subject,
            String plainText,
            String htmlBody,
            String logLabel,
            boolean propagateFailure
    ) {
        if (!isMailConfigured()) {
            log.warn("Mail not configured. Skipping {} email to {}", logLabel, to);
            return;
        }
        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            boolean multipart = htmlBody != null && !htmlBody.isBlank();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, multipart, StandardCharsets.UTF_8.name());

            String fromAddress = resolveFromAddress();
            helper.setFrom(new InternetAddress(fromAddress, SENDER_DISPLAY_NAME, StandardCharsets.UTF_8.name()));
            helper.setReplyTo(fromAddress);
            helper.setTo(to);
            helper.setSubject(subject);
            if (multipart) {
                helper.setText(plainText, htmlBody);
            } else {
                helper.setText(plainText, false);
            }

            mailSender.send(mimeMessage);
            log.info("{} email sent to {}", logLabel, to);
        } catch (Exception e) {
            log.error("Failed to send {} email to {}", logLabel, to, e);
            if (propagateFailure) {
                throw new IllegalStateException("Unable to send verification email right now. Please try again.", e);
            }
        }
    }

    public void sendPasswordResetEmail(String to, String token) {
        String resetLink = frontendUrl + "/reset-password?token=" + token;
        String body = "Hello,\n\n" +
                "You requested a password reset for your PrepLens AI account.\n\n" +
                "Click the link below to reset your password (valid for 24 hours):\n" +
                resetLink + "\n\n" +
                "If you did not request this, please ignore this email.\n\n" +
                "Best regards,\n" +
                "PrepLens AI Team";
        sendPlainTextEmail(to, "Password Reset Request - PrepLens AI", body, "Password reset", false);
    }

    public void sendWelcomeEmail(String to, String name) {
        String body = "Hello " + name + ",\n\n" +
                "Welcome to PrepLens AI! We are thrilled to have you onboard.\n" +
                "Start your learning journey, submit GitHub projects, and get your AI tailored resume today.\n\n" +
                "Best regards,\n" +
                "PrepLens AI Team";
        sendPlainTextEmail(to, "Welcome to PrepLens AI Platform!", body, "Welcome", false);
    }

    public void sendProjectReviewedEmail(String to, String userName, String projectName, String status, String feedback) {
        String statusMessage = status.equals("COMPLETED") ? "APPROVED" : "REJECTED";

        StringBuilder text = new StringBuilder();
        text.append("Hello ").append(userName).append(",\n\n");
        text.append("Your recent project submission for '").append(projectName).append("' has been reviewed.\n\n");
        text.append("Status: ").append(statusMessage).append("\n");

        if (feedback != null && !feedback.trim().isEmpty()) {
            text.append("Admin Feedback: ").append(feedback).append("\n\n");
        } else {
            text.append("\n");
        }

        if (status.equals("COMPLETED")) {
            text.append("Congratulations! 100 points have been added to your profile.\n");
        } else {
            text.append("Please check the feedback, make the necessary changes, and resubmit.\n");
        }

        text.append("\nBest regards,\nPrepLens AI Team");

        sendPlainTextEmail(to, "Update on your Project Submission: " + projectName, text.toString(), "Project review", false);
    }

    public void sendOtpEmail(String to, String otp) {
        String safeOtp = HtmlUtils.htmlEscape(otp);
        String plainText = "Hello,\n\n" +
                "Your PrepLens Learn verification code is: " + otp + "\n\n" +
                "This code is valid for 10 minutes. Enter it on the registration page to verify your email address.\n\n" +
                "If you did not request this code, you can safely ignore this email.\n\n" +
                "Regards,\n" +
                "PrepLens Learn";

        String htmlBody = """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                  <title>PrepLens Learn Verification Code</title>
                </head>
                <body style="margin:0;padding:24px;background-color:#F4F7FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background-color:#FFFFFF;border:1px solid #DCE5EC;border-radius:12px;">
                    <tr>
                      <td style="padding:28px 32px 20px 32px;border-bottom:1px solid #E2ECF3;">
                        <p style="margin:0;font-size:18px;font-weight:700;color:#16325C;letter-spacing:-0.2px;">PrepLens Learn</p>
                        <p style="margin:4px 0 0 0;font-size:13px;color:#4A7B9D;">Email Verification</p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:28px 32px;">
                        <p style="margin:0 0 14px 0;font-size:15px;line-height:1.5;color:#1E293B;">Hello,</p>
                        <p style="margin:0 0 20px 0;font-size:15px;line-height:1.5;color:#334155;">Use the verification code below to finish creating your PrepLens Learn account:</p>
                        <div style="background-color:#EAF1F6;border:1px solid #DCE5EC;border-radius:10px;padding:18px 20px;text-align:center;margin:0 0 20px 0;">
                          <span style="font-size:28px;font-weight:700;letter-spacing:6px;color:#16325C;font-family:'Courier New',Courier,monospace;">{{OTP}}</span>
                        </div>
                        <p style="margin:0 0 10px 0;font-size:13px;line-height:1.5;color:#475569;">This code is valid for <strong>10 minutes</strong>. Do not share it with anyone.</p>
                        <p style="margin:0;font-size:13px;line-height:1.5;color:#64748B;">If you did not request this verification code, you can safely ignore this email.</p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:16px 32px;background-color:#F8FAFC;border-top:1px solid #E2ECF3;border-radius:0 0 12px 12px;">
                        <p style="margin:0;font-size:12px;color:#64748B;">PrepLens Learn &bull; Exam Preparation Platform</p>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.replace("{{OTP}}", safeOtp);

        sendEmail(to, "Your PrepLens Learn verification code", plainText, htmlBody, "OTP", true);
    }
}

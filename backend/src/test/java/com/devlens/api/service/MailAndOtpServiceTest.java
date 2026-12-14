package com.devlens.api.service;

import com.devlens.api.entity.OtpVerification;
import com.devlens.api.repository.OtpVerificationRepository;
import jakarta.mail.Address;
import jakarta.mail.BodyPart;
import jakarta.mail.Message;
import jakarta.mail.Multipart;
import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.Properties;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MailAndOtpServiceTest {

    @Mock
    private JavaMailSender mailSender;

    @Mock
    private OtpVerificationRepository otpRepository;

    private MailService mailService;
    private OtpService otpService;

    @BeforeEach
    void setUp() {
        lenient().when(mailSender.createMimeMessage())
                .thenAnswer(inv -> new MimeMessage(Session.getInstance(new Properties())));
        mailService = new MailService(mailSender);
        ReflectionTestUtils.setField(mailService, "frontendUrl", "http://localhost:5173");
        otpService = new OtpService(otpRepository, mailService);
    }

    @Test
    void sendOtpEmailSupportsResendUsernameWithDisplayNameAndMultipartContent() throws Exception {
        ReflectionTestUtils.setField(mailService, "fromEmail", "resend");
        ReflectionTestUtils.setField(mailService, "mailPassword", "re_live_test_key_123");
        ReflectionTestUtils.setField(mailService, "configuredFromAddress", "noreply@preplens.in");

        mailService.sendOtpEmail("student@example.com", "123456");

        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender, times(1)).send(captor.capture());
        MimeMessage sent = captor.getValue();

        InternetAddress from = (InternetAddress) sent.getFrom()[0];
        assertEquals("noreply@preplens.in", from.getAddress());
        assertEquals("PrepLens Learn", from.getPersonal());
        assertEquals("noreply@preplens.in", ((InternetAddress) sent.getReplyTo()[0]).getAddress());
        Address[] recipients = sent.getRecipients(Message.RecipientType.TO);
        assertEquals(1, recipients.length);
        assertEquals("student@example.com", ((InternetAddress) recipients[0]).getAddress());

        String fullContent = extractAllText(sent.getContent());
        assertTrue(fullContent.contains("123456"));
        assertTrue(fullContent.contains("PrepLens Learn"));
    }

    @Test
    void sendOtpEmailSkipsPlaceholderKeysAndPropagatesRealSmtpFailure() {
        // Placeholder config should skip mail sending cleanly
        ReflectionTestUtils.setField(mailService, "fromEmail", "resend");
        ReflectionTestUtils.setField(mailService, "mailPassword", "mock_resend_key");
        mailService.sendOtpEmail("student@example.com", "654321");
        verify(mailSender, never()).send(any(MimeMessage.class));

        // Real Gmail SMTP config should propagate delivery errors so UI doesn't lie
        ReflectionTestUtils.setField(mailService, "fromEmail", "team@gmail.com");
        ReflectionTestUtils.setField(mailService, "mailPassword", "real_app_password");
        doThrow(new MailSendException("SMTP auth failed")).when(mailSender).send(any(MimeMessage.class));

        assertThrows(IllegalStateException.class, () -> otpService.generateAndSendOtp("student@example.com"));
        verify(otpRepository).saveAndFlush(any());
    }

    private String extractAllText(Object content) throws Exception {
        if (content instanceof String s) {
            return s;
        }
        if (content instanceof Multipart mp) {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < mp.getCount(); i++) {
                BodyPart part = mp.getBodyPart(i);
                sb.append(extractAllText(part.getContent())).append('\n');
            }
            return sb.toString();
        }
        return String.valueOf(content);
    }

    @Test
    void generateAndSendOtpRejectsInvalidEmail() {
        assertThrows(IllegalArgumentException.class, () -> otpService.generateAndSendOtp("invalid-email"));
        verifyNoInteractions(otpRepository);
        verifyNoInteractions(mailSender);
    }

    @Test
    void verifyOtpAcceptsMatchingRecentUnexpiredCodeAndMarksConsumedOnSuccess() {
        OtpVerification earlierOtp = new OtpVerification();
        earlierOtp.setEmail("student@example.com");
        earlierOtp.setOtpCode("111222");
        earlierOtp.setExpiresAt(LocalDateTime.now().plusMinutes(8));

        when(otpRepository.findTopByEmailAndOtpCodeAndConsumedFalseOrderByCreatedAtDesc("student@example.com", "111222"))
                .thenReturn(Optional.of(earlierOtp));

        assertTrue(otpService.verifyOtp("Student@Example.com", "111222"));
        verify(otpRepository).markConsumedByEmail("student@example.com");
        verify(otpRepository).flush();
    }
}

package com.devlens.learn.service;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.PDResources;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.graphics.form.PDFormXObject;
import org.apache.pdfbox.pdmodel.interactive.action.PDActionURI;
import org.apache.pdfbox.pdmodel.interactive.annotation.PDAnnotationLink;
import org.apache.pdfbox.pdmodel.interactive.annotation.PDAppearanceStream;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;

class PdfWatermarkSanitizerServiceTest {

    private final PdfWatermarkSanitizerService sanitizer = new PdfWatermarkSanitizerService();

    @Test
    void stripsThirdPartyHeadersWatermarksLinksAndMetadataWhilePreservingQuestions() throws Exception {
        ByteArrayOutputStream rawOut = new ByteArrayOutputStream();
        try (PDDocument doc = new PDDocument()) {
            doc.getDocumentInformation().setAuthor("AglaSem Schools");
            doc.getDocumentInformation().setCreator("schools.aglasem.com");

            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);

            // Form XObject watermark
            PDAppearanceStream form = new PDAppearanceStream(doc);
            form.setResources(new PDResources());
            form.setBBox(new PDRectangle(400, 100));
            try (PDPageContentStream formStream = new PDPageContentStream(doc, form)) {
                formStream.beginText();
                formStream.setFont(PDType1Font.HELVETICA_BOLD, 24);
                formStream.newLineAtOffset(10, 40);
                formStream.showText("schools.aglasem.com");
                formStream.endText();
            }

            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(PDType1Font.HELVETICA_BOLD, 14);
                cs.newLineAtOffset(380, 790);
                cs.showText("AglaSem Schools");
                cs.endText();

                cs.beginText();
                cs.setFont(PDType1Font.HELVETICA, 12);
                cs.newLineAtOffset(60, 720);
                cs.showText("Q20. Calculate Y for F = 100 kgf");
                cs.endText();

                cs.drawForm(form);
            }

            PDAnnotationLink link = new PDAnnotationLink();
            link.setRectangle(new PDRectangle(50, 50, 200, 20));
            PDActionURI uri = new PDActionURI();
            uri.setURI("https://schools.aglasem.com/sample-paper");
            link.setAction(uri);
            page.getAnnotations().add(link);

            doc.save(rawOut);
        }

        PdfWatermarkSanitizerService.SanitizeResult res = sanitizer.sanitizePdf(rawOut.toByteArray());

        assertTrue(res.modified());
        assertTrue(res.removedItems() >= 4);

        try (PDDocument cleanDoc = PDDocument.load(res.bytes())) {
            String extracted = new PDFTextStripper().getText(cleanDoc);
            assertFalse(extracted.toLowerCase().contains("aglasem"), "Third-party watermark text should be removed");
            assertTrue(extracted.contains("Q20. Calculate Y for F = 100 kgf"), "Actual question content must be preserved");
            assertTrue(cleanDoc.getPage(0).getAnnotations().isEmpty(), "Third-party link annotations must be stripped");
            assertEquals("PrepLens Learn", cleanDoc.getDocumentInformation().getAuthor());
            assertEquals("PrepLens Learn", cleanDoc.getDocumentInformation().getCreator());
        }
    }

    @Test
    void leavesCleanPrepLensPdfUntouched() throws Exception {
        ByteArrayOutputStream rawOut = new ByteArrayOutputStream();
        try (PDDocument doc = new PDDocument()) {
            doc.getDocumentInformation().setAuthor("PrepLens Learn");
            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(PDType1Font.HELVETICA, 12);
                cs.newLineAtOffset(60, 720);
                cs.showText("PrepLens CBSE Physics Model Paper");
                cs.endText();
            }
            doc.save(rawOut);
        }

        byte[] input = rawOut.toByteArray();
        PdfWatermarkSanitizerService.SanitizeResult res = sanitizer.sanitizePdf(input);
        assertFalse(res.modified());
        assertEquals(0, res.removedItems());
        assertArrayEquals(input, res.bytes());
    }
}

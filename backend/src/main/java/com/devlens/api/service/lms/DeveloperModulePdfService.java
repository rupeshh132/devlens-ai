package com.devlens.api.service.lms;

import com.devlens.api.entity.User;
import com.devlens.api.entity.lms.Course;
import com.devlens.api.entity.lms.EnrollmentStatus;
import com.devlens.api.entity.lms.Module;
import com.devlens.api.entity.lms.ModuleType;
import com.devlens.api.exception.ResourceNotFoundException;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.repository.lms.EnrollmentRepository;
import com.devlens.api.repository.lms.ModuleRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfContentByte;
import com.lowagie.text.pdf.PdfGState;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfPageEventHelper;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Generates Class 9-12 PrepLens Learn matching branded, watermarked A4 Master Notes PDFs
 * for Developer Academy modules, gated by active course enrollment (or ADMIN role).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DeveloperModulePdfService {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private static final Color NAVY_PRIMARY = new Color(15, 36, 84);
    private static final Color ACCENT_BLUE = new Color(37, 99, 235);
    private static final Color SUBTLE_BG = new Color(241, 245, 255);
    private static final Color CALLOUT_BG = new Color(248, 250, 252);
    private static final Color AMBER_BG = new Color(255, 251, 235);
    private static final Color AMBER_BORDER = new Color(217, 119, 6);
    private static final Color EMERALD_BG = new Color(236, 253, 245);
    private static final Color EMERALD_BORDER = new Color(5, 150, 105);
    private static final Color BORDER_GRAY = new Color(203, 213, 225);
    private static final Color TEXT_DARK = new Color(15, 23, 42);
    private static final Color TEXT_MUTED = new Color(71, 85, 105);

    private final ModuleRepository moduleRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public byte[] generateModuleNotesPdf(UUID userId, UUID moduleId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Module module = moduleRepository.findById(moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));

        Course course = module.getCourse();
        if (course == null || course.getId() == null) {
            throw new ResourceNotFoundException("Course not found for module");
        }

        boolean isAdmin = user.getRole() != null && "ADMIN".equals(user.getRole().name());
        if (!isAdmin) {
            boolean isActiveEnrolled = enrollmentRepository.findByUserIdAndCourseId(userId, course.getId())
                    .map(e -> e.getStatus() == EnrollmentStatus.ACTIVE)
                    .orElse(false);
            if (!isActiveEnrolled) {
                throw new AccessDeniedException("You must be enrolled in this course to access module notes PDF.");
            }
        }

        byte[] logoBytes = loadRoundLogoBytes();
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        String courseTitle = sanitizeText(course.getTitle() != null ? course.getTitle() : "PrepLens Academy Track");
        String topicGroup = sanitizeText(module.getTopicGroup() != null && !module.getTopicGroup().isBlank()
                ? module.getTopicGroup() : "Core Engineering Unit");
        String moduleTitle = sanitizeText(module.getTitle() != null ? module.getTitle() : "Module Study Notes");
        List<SubtopicItem> subtopics = parseSubtopics(module.getSubtopicsJson());

        try {
            Document document = new Document(PageSize.A4, 42, 42, 40, 52);
            document.addTitle(moduleTitle + " - PrepLens Master Notes");
            document.addSubject(courseTitle + " | " + topicGroup);
            document.addAuthor("PrepLens Developer Academy");
            PdfWriter writer = PdfWriter.getInstance(document, out);
            writer.setPageEvent(new BrandedWatermarkEvent(
                    logoBytes,
                    "PrepLens - Achieve Your Dreams | " + courseTitle,
                    courseTitle
            ));
            document.open();

            Font heroTitleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 15.5f, Color.WHITE);
            Font heroSubFont = FontFactory.getFont(FontFactory.HELVETICA, 9.2f, new Color(219, 234, 254));
            Font moduleHeadingFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 15.5f, NAVY_PRIMARY);
            Font sectionFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12.2f, NAVY_PRIMARY);
            Font subHeadFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10.5f, ACCENT_BLUE);
            Font bodyBold = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9.6f, TEXT_DARK);
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 9.4f, TEXT_MUTED);
            Font codeFont = FontFactory.getFont(FontFactory.COURIER, 8.4f, TEXT_DARK);
            Font tableHeadFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9.0f, NAVY_PRIMARY);
            Font tableCellFont = FontFactory.getFont(FontFactory.HELVETICA, 8.7f, TEXT_DARK);
            Font metaKeyFont = FontFactory.getFont(FontFactory.HELVETICA, 8.2f, TEXT_MUTED);
            Font metaValFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9.0f, NAVY_PRIMARY);

            addHeroBanner(
                    document,
                    logoBytes,
                    courseTitle + " - Master Notes",
                    topicGroup + "  |  PrepLens Developer Academy & Architecture Reference",
                    heroTitleFont,
                    heroSubFont
            );

            Paragraph titlePara = new Paragraph(moduleTitle, moduleHeadingFont);
            titlePara.setSpacingBefore(12);
            titlePara.setSpacingAfter(6);
            document.add(titlePara);

            addMetadataStrip(document, module, subtopics.size(), metaKeyFont, metaValFont);

            if (!subtopics.isEmpty()) {
                addSectionHeading(writer, document, "Curriculum Subtopics & Lecture Roadmap", sectionFont);
                int idx = 1;
                for (SubtopicItem item : subtopics) {
                    ensureSpace(writer, document, 65f);
                    String cardTitle = idx + ". " + item.title
                            + (item.durationMinutes != null && item.durationMinutes > 0
                            ? " (" + item.durationMinutes + " min)"
                            : "");
                    StringBuilder bodyBuilder = new StringBuilder();
                    if (!item.summary.isBlank()) {
                        bodyBuilder.append(item.summary);
                    }
                    if (!item.keyTakeaways.isEmpty()) {
                        if (bodyBuilder.length() > 0) bodyBuilder.append("\n");
                        for (String kt : item.keyTakeaways) {
                            bodyBuilder.append("  * ").append(kt).append("\n");
                        }
                    }
                    if (bodyBuilder.length() == 0) {
                        bodyBuilder.append("Covered in guided lecture and architectural notes below.");
                    }
                    addCalloutBox(document, cardTitle, bodyBuilder.toString().trim(),
                            CALLOUT_BG, ACCENT_BLUE, bodyBold, bodyFont);
                    idx++;
                }
            }

            String textContent = module.getTextContent();
            if (textContent != null && !textContent.isBlank()) {
                renderMarkdownContent(writer, document, textContent,
                        sectionFont, subHeadFont, bodyBold, bodyFont, codeFont, tableHeadFont, tableCellFont);
            } else {
                addSectionHeading(writer, document, "Core Architecture & Study Checklist", sectionFont);
                addCalloutBox(document, "STUDY CHECKPOINTS",
                        "* Review every topic lecture video and map each architectural pattern to production code.\n"
                                + "* Practice edge cases, validation boundaries, and performance trade-offs.\n"
                                + "* Complete all Practice Assessments before submitting your Capstone Project.",
                        SUBTLE_BG, ACCENT_BLUE, bodyBold, bodyFont);
            }

            if (module.getType() == ModuleType.PROJECT) {
                ensureSpace(writer, document, 95f);
                addSectionHeading(writer, document, "Capstone Verification & Dual Credential Rules", sectionFont);
                addCalloutBox(document, "SUBMISSION REQUIREMENTS FOR CERTIFICATE APPROVAL",
                        "1. Push clean, documented production source code to a public GitHub repository (https://github.com/...).\n"
                                + "2. Deploy a live interactive build on Vercel (https://<project>.vercel.app) or equivalent public HTTPS URL.\n"
                                + "3. Submit both URLs inside the PrepLens Capstone Portal. Once verified by Admin, both your Course Completion Certificate and Virtual Internship Certificate unlock immediately with QR verification.",
                        EMERALD_BG, EMERALD_BORDER, bodyBold, bodyFont);
            }

            document.close();
        } catch (Exception e) {
            log.error("Failed generating Developer Academy module PDF for module {}", moduleId, e);
            throw new RuntimeException("Error generating module master notes PDF", e);
        }

        return out.toByteArray();
    }

    private void renderMarkdownContent(PdfWriter writer, Document document, String markdown,
                                       Font sectionFont, Font subHeadFont, Font bodyBold,
                                       Font bodyFont, Font codeFont,
                                       Font tableHeadFont, Font tableCellFont) throws DocumentException {
        String normalized = markdown.replace("\r\n", "\n").replace("\r", "\n");
        String[] lines = normalized.split("\n", -1);

        boolean inCodeBlock = false;
        String codeLang = "";
        List<String> codeLines = new ArrayList<>();
        List<String> tableLines = new ArrayList<>();
        StringBuilder paragraphBuffer = new StringBuilder();

        for (String rawLine : lines) {
            String trimmed = rawLine.trim();

            if (trimmed.startsWith("```")) {
                flushParagraph(document, paragraphBuffer, bodyFont);
                flushTable(writer, document, tableLines, tableHeadFont, tableCellFont);

                if (!inCodeBlock) {
                    inCodeBlock = true;
                    codeLang = trimmed.substring(3).trim();
                    codeLines.clear();
                } else {
                    flushCodeBlock(writer, document, codeLang, codeLines, bodyBold, codeFont);
                    inCodeBlock = false;
                    codeLang = "";
                    codeLines.clear();
                }
                continue;
            }

            if (inCodeBlock) {
                codeLines.add(rawLine);
                continue;
            }

            if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
                flushParagraph(document, paragraphBuffer, bodyFont);
                tableLines.add(trimmed);
                continue;
            } else if (!tableLines.isEmpty()) {
                flushTable(writer, document, tableLines, tableHeadFont, tableCellFont);
            }

            if (trimmed.isEmpty()) {
                flushParagraph(document, paragraphBuffer, bodyFont);
                continue;
            }

            if (trimmed.startsWith("### ") || trimmed.startsWith("#### ")) {
                flushParagraph(document, paragraphBuffer, bodyFont);
                ensureSpace(writer, document, 55f);
                String text = trimmed.replaceFirst("^#{3,4}\\s+", "");
                Paragraph sub = new Paragraph(stripInlineMarkdown(text), subHeadFont);
                sub.setSpacingBefore(8);
                sub.setSpacingAfter(3);
                document.add(sub);
                continue;
            }

            if (trimmed.startsWith("# ") || trimmed.startsWith("## ")) {
                flushParagraph(document, paragraphBuffer, bodyFont);
                String heading = trimmed.replaceFirst("^#{1,2}\\s+", "");
                addSectionHeading(writer, document, stripInlineMarkdown(heading), sectionFont);
                continue;
            }

            if (trimmed.startsWith("> ")) {
                flushParagraph(document, paragraphBuffer, bodyFont);
                ensureSpace(writer, document, 55f);
                String quoteText = stripInlineMarkdown(trimmed.substring(2).trim());
                addCalloutBox(document, "KEY ARCHITECTURE NOTE", quoteText,
                        AMBER_BG, AMBER_BORDER, bodyBold, bodyFont);
                continue;
            }

            if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                flushParagraph(document, paragraphBuffer, bodyFont);
                ensureSpace(writer, document, 28f);
                String bulletBody = stripInlineMarkdown(trimmed.substring(2).trim());
                Paragraph bp = new Paragraph("  *  " + bulletBody, bodyFont);
                bp.setLeading(13.5f);
                bp.setIndentationLeft(10);
                bp.setSpacingAfter(3.5f);
                document.add(bp);
                continue;
            }

            if (trimmed.matches("^\\d+[.)]\\s+.*")) {
                flushParagraph(document, paragraphBuffer, bodyFont);
                ensureSpace(writer, document, 28f);
                Paragraph np = new Paragraph("  " + stripInlineMarkdown(trimmed), bodyFont);
                np.setLeading(13.5f);
                np.setIndentationLeft(8);
                np.setSpacingAfter(3.5f);
                document.add(np);
                continue;
            }

            if (paragraphBuffer.length() > 0) {
                paragraphBuffer.append(" ");
            }
            paragraphBuffer.append(trimmed);
        }

        if (inCodeBlock && !codeLines.isEmpty()) {
            flushCodeBlock(writer, document, codeLang, codeLines, bodyBold, codeFont);
        }
        flushTable(writer, document, tableLines, tableHeadFont, tableCellFont);
        flushParagraph(document, paragraphBuffer, bodyFont);
    }

    private void flushParagraph(Document doc, StringBuilder buf, Font bodyFont) throws DocumentException {
        if (buf.length() == 0) return;
        Paragraph p = new Paragraph(stripInlineMarkdown(buf.toString()), bodyFont);
        p.setLeading(13.8f);
        p.setSpacingAfter(6f);
        doc.add(p);
        buf.setLength(0);
    }

    private void flushCodeBlock(PdfWriter writer, Document doc, String lang,
                                List<String> lines, Font headerFont, Font codeFont) throws DocumentException {
        if (lines.isEmpty()) return;
        ensureSpace(writer, doc, 75f);

        String label = (lang != null && !lang.isBlank())
                ? lang.toUpperCase() + " REFERENCE SNIPPET"
                : "CODE EXAMPLE";

        StringBuilder joined = new StringBuilder();
        for (int i = 0; i < lines.size(); i++) {
            joined.append(sanitizeCodeLine(lines.get(i)));
            if (i < lines.size() - 1) joined.append("\n");
        }

        PdfPTable box = new PdfPTable(1);
        box.setWidthPercentage(100);
        box.setSpacingBefore(4);
        box.setSpacingAfter(8);

        PdfPCell cell = new PdfPCell();
        cell.setBackgroundColor(CALLOUT_BG);
        cell.setBorderColor(BORDER_GRAY);
        cell.setBorderWidth(0.6f);
        cell.setBorderColorLeft(ACCENT_BLUE);
        cell.setBorderWidthLeft(3f);
        cell.setPadding(9);

        Paragraph h = new Paragraph(sanitizeText(label), headerFont);
        h.setSpacingAfter(4);
        Paragraph code = new Paragraph(joined.toString(), codeFont);
        code.setLeading(11.5f);
        cell.addElement(h);
        cell.addElement(code);
        box.addCell(cell);
        doc.add(box);
    }

    private void flushTable(PdfWriter writer, Document doc, List<String> tableLines,
                            Font headFont, Font cellFont) throws DocumentException {
        if (tableLines.isEmpty()) return;

        List<List<String>> parsedRows = new ArrayList<>();
        for (String line : tableLines) {
            List<String> cols = splitTableRow(line);
            if (!cols.isEmpty() && !isSeparatorRow(cols)) {
                parsedRows.add(cols);
            }
        }
        tableLines.clear();

        if (parsedRows.isEmpty()) return;
        int colCount = parsedRows.get(0).size();
        if (colCount <= 0) return;

        ensureSpace(writer, doc, 70f);
        PdfPTable table = new PdfPTable(colCount);
        table.setWidthPercentage(100);
        table.setSpacingBefore(5);
        table.setSpacingAfter(9);

        List<String> headers = parsedRows.get(0);
        for (int c = 0; c < colCount; c++) {
            String h = c < headers.size() ? stripInlineMarkdown(headers.get(c)) : "";
            PdfPCell cell = new PdfPCell(new Phrase(h, headFont));
            cell.setBackgroundColor(SUBTLE_BG);
            cell.setBorderColor(BORDER_GRAY);
            cell.setPadding(6f);
            table.addCell(cell);
        }

        for (int r = 1; r < parsedRows.size(); r++) {
            List<String> row = parsedRows.get(r);
            boolean shaded = (r % 2 == 0);
            for (int c = 0; c < colCount; c++) {
                String val = c < row.size() ? stripInlineMarkdown(row.get(c)) : "";
                PdfPCell cell = new PdfPCell(new Phrase(val, cellFont));
                if (shaded) cell.setBackgroundColor(CALLOUT_BG);
                cell.setBorderColor(BORDER_GRAY);
                cell.setPadding(5.5f);
                table.addCell(cell);
            }
        }
        doc.add(table);
    }

    private List<String> splitTableRow(String line) {
        String trimmed = line.trim();
        if (trimmed.startsWith("|")) trimmed = trimmed.substring(1);
        if (trimmed.endsWith("|")) trimmed = trimmed.substring(0, trimmed.length() - 1);
        String[] parts = trimmed.split("\\|", -1);
        List<String> cols = new ArrayList<>();
        for (String part : parts) {
            cols.add(part.trim());
        }
        return cols;
    }

    private boolean isSeparatorRow(List<String> cols) {
        for (String col : cols) {
            if (!col.matches("^:?-{2,}:?$")) {
                return false;
            }
        }
        return !cols.isEmpty();
    }

    private void addHeroBanner(Document doc, byte[] logoBytes, String titleText, String subtitleText,
                               Font titleFont, Font subFont) throws DocumentException {
        PdfPTable banner = new PdfPTable(logoBytes != null ? new float[]{1.1f, 6.9f} : new float[]{1f});
        banner.setWidthPercentage(100);

        if (logoBytes != null) {
            PdfPCell logoCell = new PdfPCell();
            logoCell.setBackgroundColor(NAVY_PRIMARY);
            logoCell.setBorder(Rectangle.NO_BORDER);
            logoCell.setPadding(12);
            logoCell.setVerticalAlignment(Element.ALIGN_MIDDLE);
            logoCell.setHorizontalAlignment(Element.ALIGN_CENTER);
            try {
                Image img = Image.getInstance(logoBytes);
                img.scaleToFit(42, 42);
                logoCell.addElement(img);
            } catch (Exception ignored) {}
            banner.addCell(logoCell);
        }

        PdfPCell textCell = new PdfPCell();
        textCell.setBackgroundColor(NAVY_PRIMARY);
        textCell.setBorder(Rectangle.NO_BORDER);
        textCell.setPaddingTop(12);
        textCell.setPaddingBottom(12);
        textCell.setPaddingRight(14);
        textCell.setPaddingLeft(logoBytes != null ? 4 : 14);
        textCell.setVerticalAlignment(Element.ALIGN_MIDDLE);

        Paragraph t = new Paragraph(sanitizeText(titleText), titleFont);
        Paragraph s = new Paragraph(sanitizeText(subtitleText), subFont);
        s.setSpacingBefore(3);
        textCell.addElement(t);
        textCell.addElement(s);
        banner.addCell(textCell);

        doc.add(banner);
    }

    private void addMetadataStrip(Document doc, Module module, int subtopicCount,
                                  Font keyFont, Font valFont) throws DocumentException {
        PdfPTable strip = new PdfPTable(4);
        strip.setWidthPercentage(100);
        strip.setSpacingBefore(2);
        strip.setSpacingAfter(8);

        String topic = module.getTopicGroup() != null && !module.getTopicGroup().isBlank()
                ? module.getTopicGroup() : "Module " + module.getOrderIndex();
        String duration = module.getEstimatedMinutes() != null
                ? module.getEstimatedMinutes() + " Minutes" : "45 Minutes";
        String format = module.getType() != null ? module.getType().name() : "VIDEO";

        String[][] cells = {
                {"Module Unit", "Module #" + (module.getOrderIndex() != null ? module.getOrderIndex() : 1)},
                {"Topic Focus", topic},
                {"Subtopics", subtopicCount + " Guided Units"},
                {"Study Time", duration + " (" + format + ")"}
        };
        for (String[] pair : cells) {
            PdfPCell c = new PdfPCell();
            c.setBackgroundColor(CALLOUT_BG);
            c.setBorderColor(BORDER_GRAY);
            c.setPadding(6);
            Paragraph p1 = new Paragraph(sanitizeText(pair[0]), valFont);
            Paragraph p2 = new Paragraph(sanitizeText(pair[1]), keyFont);
            c.addElement(p1);
            c.addElement(p2);
            strip.addCell(c);
        }
        doc.add(strip);
    }

    private void addSectionHeading(PdfWriter writer, Document doc, String heading, Font sectionFont) throws DocumentException {
        ensureSpace(writer, doc, 95f);
        PdfPTable bar = new PdfPTable(new float[]{0.14f, 9.86f});
        bar.setWidthPercentage(100);
        bar.setSpacingBefore(12);
        bar.setSpacingAfter(5);

        PdfPCell accent = new PdfPCell();
        accent.setBackgroundColor(ACCENT_BLUE);
        accent.setBorder(Rectangle.NO_BORDER);
        bar.addCell(accent);

        PdfPCell titleCell = new PdfPCell(new Phrase(sanitizeText(heading), sectionFont));
        titleCell.setBorder(Rectangle.NO_BORDER);
        titleCell.setPaddingLeft(8);
        titleCell.setPaddingTop(2);
        titleCell.setPaddingBottom(3);
        bar.addCell(titleCell);

        doc.add(bar);
    }

    private void addCalloutBox(Document doc, String title, String body, Color bg, Color borderColor,
                               Font titleFont, Font bodyFont) throws DocumentException {
        PdfPTable box = new PdfPTable(1);
        box.setWidthPercentage(100);
        box.setSpacingBefore(4);
        box.setSpacingAfter(8);

        PdfPCell cell = new PdfPCell();
        cell.setBackgroundColor(bg);
        cell.setBorderColor(BORDER_GRAY);
        cell.setBorderWidth(0.6f);
        cell.setBorderColorLeft(borderColor);
        cell.setBorderWidthLeft(3f);
        cell.setPadding(10);

        Paragraph h = new Paragraph(sanitizeText(title), titleFont);
        h.setSpacingAfter(3);
        Paragraph b = new Paragraph(sanitizeText(body), bodyFont);
        b.setLeading(13.5f);
        cell.addElement(h);
        cell.addElement(b);
        box.addCell(cell);
        doc.add(box);
    }

    private void ensureSpace(PdfWriter writer, Document doc, float minPoints) {
        if (writer != null && writer.getVerticalPosition(true) - doc.bottom() < minPoints) {
            doc.newPage();
        }
    }

    private List<SubtopicItem> parseSubtopics(String subtopicsJson) {
        List<SubtopicItem> items = new ArrayList<>();
        if (subtopicsJson == null || subtopicsJson.isBlank()) return items;
        try {
            JsonNode root = OBJECT_MAPPER.readTree(subtopicsJson);
            if (!root.isArray()) return items;
            for (JsonNode node : root) {
                String title = node.path("title").asText("");
                if (title.isBlank()) continue;
                String summary = node.path("summary").asText("");
                Integer duration = node.has("durationMinutes") ? node.get("durationMinutes").asInt() : null;
                List<String> takeaways = new ArrayList<>();
                JsonNode ktNode = node.path("keyTakeaways");
                if (ktNode.isArray()) {
                    for (JsonNode kt : ktNode) {
                        String val = kt.asText("");
                        if (!val.isBlank()) takeaways.add(val);
                    }
                }
                items.add(new SubtopicItem(title, summary, duration, takeaways));
            }
        } catch (Exception e) {
            log.warn("Unable to parse subtopicsJson for module PDF: {}", e.getMessage());
        }
        return items;
    }

    private byte[] loadRoundLogoBytes() {
        try {
            ClassPathResource res = new ClassPathResource("images/preplens_round_logo.png");
            if (res.exists()) {
                try (InputStream is = res.getInputStream()) {
                    return is.readAllBytes();
                }
            }
        } catch (Exception ignored) {}
        return null;
    }

    private static String stripInlineMarkdown(String text) {
        if (text == null) return "";
        String cleaned = text
                .replaceAll("\\*\\*([^*]+)\\*\\*", "$1")
                .replaceAll("__([^_]+)__", "$1")
                .replaceAll("`([^`]+)`", "$1")
                .replaceAll("\\[([^\\]]+)\\]\\([^)]+\\)", "$1");
        return sanitizeText(cleaned);
    }

    private static String sanitizeCodeLine(String line) {
        if (line == null) return "";
        return replaceCommonUnicode(line).replaceAll("[^\\x20-\\x7E\\t]", " ");
    }

    private static String sanitizeText(String raw) {
        if (raw == null) return "";
        return replaceCommonUnicode(raw)
                .replaceAll("[^\\x20-\\x7E\\n\\r\\t]", " ")
                .replaceAll(" {2,}", " ")
                .trim();
    }

    private static String replaceCommonUnicode(String raw) {
        return raw
                .replace("→", " -> ").replace("←", " <- ").replace("↔", " <-> ").replace("⇒", " => ")
                .replace("×", " x ").replace("·", ".").replace("÷", "/")
                .replace("≤", "<=").replace("≥", ">=").replace("≠", "!=").replace("≈", "~=")
                .replace("’", "'").replace("‘", "'").replace("“", "\"").replace("”", "\"")
                .replace("—", " - ").replace("–", "-").replace("•", "*")
                .replace("✓", "[OK]").replace("✗", "[X]").replace("☑", "[x]");
    }

    private static final class SubtopicItem {
        final String title;
        final String summary;
        final Integer durationMinutes;
        final List<String> keyTakeaways;

        SubtopicItem(String title, String summary, Integer durationMinutes, List<String> keyTakeaways) {
            this.title = title;
            this.summary = summary;
            this.durationMinutes = durationMinutes;
            this.keyTakeaways = keyTakeaways;
        }
    }

    /**
     * Draws centered translucent PrepLens round emblem watermark + bottom rule/footer on each PDF page.
     */
    static class BrandedWatermarkEvent extends PdfPageEventHelper {
        private final byte[] logoBytes;
        private final String footerLeft;
        private final String headerTag;
        private Image cachedLogo;

        BrandedWatermarkEvent(byte[] logoBytes, String footerLeft, String headerTag) {
            this.logoBytes = logoBytes;
            this.footerLeft = sanitizeText(footerLeft);
            this.headerTag = sanitizeText(headerTag);
        }

        @Override
        public void onEndPage(PdfWriter writer, Document document) {
            Rectangle page = document.getPageSize();
            float cx = (page.getLeft() + page.getRight()) / 2f;
            float cy = (page.getBottom() + page.getTop()) / 2f;

            PdfContentByte under = writer.getDirectContentUnder();
            under.saveState();
            try {
                PdfGState gs = new PdfGState();
                gs.setFillOpacity(0.16f);
                gs.setStrokeOpacity(0.16f);
                under.setGState(gs);

                if (logoBytes != null) {
                    if (cachedLogo == null) {
                        cachedLogo = Image.getInstance(logoBytes);
                    }
                    float size = 215f;
                    cachedLogo.scaleAbsolute(size, size);
                    cachedLogo.setAbsolutePosition(cx - size / 2f, cy - size / 2f);
                    under.addImage(cachedLogo);
                } else {
                    under.beginText();
                    BaseFont bf = BaseFont.createFont(BaseFont.HELVETICA_BOLD, BaseFont.WINANSI, BaseFont.EMBEDDED);
                    under.setFontAndSize(bf, 34);
                    under.setColorFill(new Color(148, 163, 184));
                    under.showTextAligned(Element.ALIGN_CENTER, "PREPLENS - " + headerTag, cx, cy, 42);
                    under.endText();
                }
            } catch (Exception ignored) {}
            under.restoreState();

            PdfContentByte over = writer.getDirectContent();
            over.saveState();
            try {
                float left = document.left();
                float right = document.right();
                float footerY = document.bottom() - 18f;

                over.setColorStroke(BORDER_GRAY);
                over.setLineWidth(0.6f);
                over.moveTo(left, footerY + 12f);
                over.lineTo(right, footerY + 12f);
                over.stroke();

                BaseFont bfFooter = BaseFont.createFont(BaseFont.HELVETICA, BaseFont.WINANSI, BaseFont.EMBEDDED);
                over.beginText();
                over.setFontAndSize(bfFooter, 9f);
                over.setColorFill(new Color(100, 116, 139));
                over.showTextAligned(Element.ALIGN_LEFT, footerLeft, left, footerY, 0);
                over.showTextAligned(Element.ALIGN_RIGHT, "Page " + writer.getPageNumber(), right, footerY, 0);
                over.endText();
            } catch (Exception ignored) {}
            over.restoreState();
        }
    }
}

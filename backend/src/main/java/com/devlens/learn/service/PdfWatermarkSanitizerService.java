package com.devlens.learn.service;

import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.contentstream.PDFStreamEngine;
import org.apache.pdfbox.contentstream.operator.DrawObject;
import org.apache.pdfbox.contentstream.operator.Operator;
import org.apache.pdfbox.contentstream.operator.OperatorName;
import org.apache.pdfbox.contentstream.operator.state.Restore;
import org.apache.pdfbox.contentstream.operator.state.Save;
import org.apache.pdfbox.contentstream.operator.text.*;
import org.apache.pdfbox.cos.*;
import org.apache.pdfbox.pdfparser.PDFStreamParser;
import org.apache.pdfbox.pdfwriter.ContentStreamWriter;
import org.apache.pdfbox.pdmodel.*;
import org.apache.pdfbox.pdmodel.common.PDMetadata;
import org.apache.pdfbox.pdmodel.common.PDStream;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.graphics.PDXObject;
import org.apache.pdfbox.pdmodel.graphics.form.PDFormXObject;
import org.apache.pdfbox.pdmodel.graphics.optionalcontent.PDOptionalContentGroup;
import org.apache.pdfbox.pdmodel.graphics.optionalcontent.PDOptionalContentProperties;
import org.apache.pdfbox.pdmodel.interactive.action.PDAction;
import org.apache.pdfbox.pdmodel.interactive.action.PDActionURI;
import org.apache.pdfbox.pdmodel.interactive.annotation.PDAnnotation;
import org.apache.pdfbox.pdmodel.interactive.annotation.PDAnnotationLink;
import org.springframework.stereotype.Service;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.Pattern;

/**
 * Strips third-party educational portal watermarks, headers, link annotations,
 * watermark layers, and metadata (e.g. AglaSem Schools, aglasem.com, SelfStudys,
 * Vedantu, LearnCBSE, etc.) from uploaded PDFs while preserving PrepLens content.
 */
@Slf4j
@Service
public class PdfWatermarkSanitizerService {

    public record SanitizeResult(byte[] bytes, boolean modified, int removedItems) {}

    private static final Pattern THIRD_PARTY_PATTERN = Pattern.compile(
            "(?i)(aglasem|schools\\.aglasem|aglasem\\.com|selfstudys|learncbse|vedantu|byjus|byju's|toppr|oswaal|tiwariacademy|tiwari\\s*academy|shaalaa|ncerthelp|edurev|meritnation|embibe)"
    );

    private static final Set<String> TEXT_SHOW_OPERATORS = Set.of(
            OperatorName.SHOW_TEXT,                    // Tj
            OperatorName.SHOW_TEXT_ADJUSTED,           // TJ
            OperatorName.SHOW_TEXT_LINE,               // '
            OperatorName.SHOW_TEXT_LINE_AND_SPACE      // "
    );

    private static final Set<String> LINE_BREAK_OPERATORS = Set.of(
            OperatorName.BEGIN_TEXT,                   // BT
            OperatorName.END_TEXT,                     // ET
            OperatorName.MOVE_TEXT,                    // Td
            OperatorName.MOVE_TEXT_SET_LEADING,        // TD
            OperatorName.SET_MATRIX,                   // Tm
            OperatorName.NEXT_LINE                     // T*
    );

    public SanitizeResult sanitizePdf(byte[] pdfBytes) {
        if (pdfBytes == null || pdfBytes.length < 8) {
            return new SanitizeResult(pdfBytes, false, 0);
        }

        try (PDDocument document = PDDocument.load(pdfBytes)) {
            int removed = 0;

            removed += sanitizeMetadata(document);
            removed += sanitizeOptionalContentLayers(document);

            Set<COSBase> visitedForms = Collections.newSetFromMap(new IdentityHashMap<>());
            for (PDPage page : document.getPages()) {
                removed += sanitizeAnnotations(page);
                removed += sanitizePageAndResources(document, page, visitedForms);
            }

            if (removed == 0) {
                return new SanitizeResult(pdfBytes, false, 0);
            }

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            document.save(out);
            log.info("Sanitized PDF ({} bytes -> {} bytes), stripped {} third-party watermark/metadata items.",
                    pdfBytes.length, out.size(), removed);
            return new SanitizeResult(out.toByteArray(), true, removed);
        } catch (Exception e) {
            log.warn("PDF watermark sanitization skipped due to parse/write error: {}", e.getMessage());
            return new SanitizeResult(pdfBytes, false, 0);
        }
    }

    static boolean containsThirdPartyBrand(String text) {
        if (text == null || text.isBlank()) {
            return false;
        }
        String compact = text.replaceAll("\\s+", " ").trim();
        if (THIRD_PARTY_PATTERN.matcher(compact).find()) {
            return true;
        }
        // Catch spaced-out watermark strings like "A g l a S e m" or "a g l a s e m . c o m"
        String squashed = text.replaceAll("[^A-Za-z0-9.]", "");
        return THIRD_PARTY_PATTERN.matcher(squashed).find();
    }

    private int sanitizeMetadata(PDDocument document) {
        int removed = 0;
        PDDocumentInformation info = document.getDocumentInformation();
        if (info != null) {
            if (containsThirdPartyBrand(info.getTitle())) {
                info.setTitle("PrepLens Learn Study Material");
                removed++;
            }
            if (containsThirdPartyBrand(info.getAuthor())) {
                info.setAuthor("PrepLens Learn");
                removed++;
            }
            if (containsThirdPartyBrand(info.getSubject())) {
                info.setSubject("PrepLens Learn Academic Resource");
                removed++;
            }
            if (containsThirdPartyBrand(info.getCreator())) {
                info.setCreator("PrepLens Learn");
                removed++;
            }
            if (containsThirdPartyBrand(info.getProducer())) {
                info.setProducer("PrepLens Learn");
                removed++;
            }
            if (containsThirdPartyBrand(info.getKeywords())) {
                info.setKeywords("PrepLens Learn");
                removed++;
            }
        }

        PDDocumentCatalog catalog = document.getDocumentCatalog();
        PDMetadata xmp = catalog.getMetadata();
        if (xmp != null) {
            try {
                byte[] raw = xmp.toByteArray();
                String xml = new String(raw, StandardCharsets.UTF_8);
                if (containsThirdPartyBrand(xml)) {
                    catalog.setMetadata(null);
                    removed++;
                }
            } catch (IOException ignored) {
                // ignore unreadable XMP stream
            }
        }
        return removed;
    }

    private int sanitizeOptionalContentLayers(PDDocument document) {
        int removed = 0;
        PDOptionalContentProperties ocProps = document.getDocumentCatalog().getOCProperties();
        if (ocProps == null) {
            return 0;
        }
        for (PDOptionalContentGroup group : ocProps.getOptionalContentGroups()) {
            String name = group.getName();
            if (containsThirdPartyBrand(name)) {
                ocProps.setGroupEnabled(group, false);
                removed++;
            }
        }
        return removed;
    }

    private int sanitizeAnnotations(PDPage page) throws IOException {
        List<PDAnnotation> annotations = page.getAnnotations();
        if (annotations == null || annotations.isEmpty()) {
            return 0;
        }

        int removed = 0;
        List<PDAnnotation> kept = new ArrayList<>();
        for (PDAnnotation ann : annotations) {
            boolean shouldRemove = containsThirdPartyBrand(ann.getContents())
                    || containsThirdPartyBrand(ann.getAnnotationName())
                    || containsThirdPartyBrand(ann.getSubtype());

            if (!shouldRemove && ann instanceof PDAnnotationLink link) {
                PDAction action = link.getAction();
                if (action instanceof PDActionURI uriAction && containsThirdPartyBrand(uriAction.getURI())) {
                    shouldRemove = true;
                }
            }

            if (shouldRemove) {
                removed++;
            } else {
                kept.add(ann);
            }
        }
        if (removed > 0) {
            if (kept.isEmpty()) {
                page.getCOSObject().removeItem(COSName.ANNOTS);
            } else {
                page.setAnnotations(kept);
            }
        }
        return removed;
    }

    private int sanitizePageAndResources(PDDocument document, PDPage page, Set<COSBase> visitedForms) throws IOException {
        int removed = 0;

        // 1. Collect decoded Unicode text for every text-showing operator in the page stream
        TextOperatorCollector collector = new TextOperatorCollector();
        collector.processPage(page);

        // 2. Rewrite page content stream if any text line matches third-party brands
        List<TextOpRecord> pageRecords = collector.recordsForStream(null);
        Set<Integer> flaggedOpIndices = findFlaggedOperatorIndices(pageRecords);
        if (!flaggedOpIndices.isEmpty()) {
            PDFStreamParser parser = new PDFStreamParser(page);
            parser.parse();
            List<Object> tokens = parser.getTokens();
            int stripped = blankFlaggedTextOperators(tokens, flaggedOpIndices);
            if (stripped > 0) {
                PDStream cleanStream = new PDStream(document);
                try (OutputStream out = cleanStream.createOutputStream(COSName.FLATE_DECODE)) {
                    ContentStreamWriter writer = new ContentStreamWriter(out);
                    writer.writeTokens(tokens);
                }
                page.setContents(cleanStream);
                removed += stripped;
            }
        }

        // 3. Recursively sanitize Form XObjects attached to page resources
        removed += sanitizeFormXObjects(page.getResources(), collector, visitedForms);
        return removed;
    }

    private int sanitizeFormXObjects(
            PDResources resources,
            TextOperatorCollector collector,
            Set<COSBase> visitedForms
    ) throws IOException {
        if (resources == null) {
            return 0;
        }
        int removed = 0;
        for (COSName name : resources.getXObjectNames()) {
            PDXObject xObj = resources.getXObject(name);
            if (xObj instanceof PDFormXObject form) {
                COSStream cosStream = form.getCOSObject();
                if (!visitedForms.add(cosStream)) {
                    continue;
                }
                List<TextOpRecord> formRecords = collector.recordsForStream(cosStream);
                Set<Integer> flaggedOpIndices = findFlaggedOperatorIndices(formRecords);
                if (!flaggedOpIndices.isEmpty()) {
                    PDFStreamParser parser = new PDFStreamParser(form);
                    parser.parse();
                    List<Object> tokens = parser.getTokens();
                    int stripped = blankFlaggedTextOperators(tokens, flaggedOpIndices);
                    if (stripped > 0) {
                        try (OutputStream out = form.getCOSObject().createOutputStream(COSName.FLATE_DECODE)) {
                            ContentStreamWriter writer = new ContentStreamWriter(out);
                            writer.writeTokens(tokens);
                        }
                        removed += stripped;
                    }
                }
                removed += sanitizeFormXObjects(form.getResources(), collector, visitedForms);
            }
        }
        return removed;
    }

    private static Set<Integer> findFlaggedOperatorIndices(List<TextOpRecord> records) {
        if (records == null || records.isEmpty()) {
            return Collections.emptySet();
        }
        Set<Integer> flagged = new HashSet<>();
        int i = 0;
        while (i < records.size()) {
            int runId = records.get(i).lineRunId();
            int j = i;
            StringBuilder lineText = new StringBuilder();
            while (j < records.size() && records.get(j).lineRunId() == runId) {
                TextOpRecord rec = records.get(j);
                if (containsThirdPartyBrand(rec.decodedText())) {
                    flagged.add(rec.textOpIndex());
                }
                lineText.append(rec.decodedText());
                j++;
            }
            if (containsThirdPartyBrand(lineText.toString())) {
                for (int k = i; k < j; k++) {
                    flagged.add(records.get(k).textOpIndex());
                }
            }
            i = j;
        }
        return flagged;
    }

    private static int blankFlaggedTextOperators(List<Object> tokens, Set<Integer> flaggedTextOpIndices) {
        int currentTextOpIndex = 0;
        int stripped = 0;
        for (int i = 0; i < tokens.size(); i++) {
            Object tok = tokens.get(i);
            if (tok instanceof Operator op && TEXT_SHOW_OPERATORS.contains(op.getName())) {
                if (flaggedTextOpIndices.contains(currentTextOpIndex) && i > 0) {
                    Object operand = tokens.get(i - 1);
                    if (operand instanceof COSString) {
                        tokens.set(i - 1, new COSString(""));
                        stripped++;
                    } else if (operand instanceof COSArray) {
                        tokens.set(i - 1, new COSArray());
                        stripped++;
                    }
                }
                currentTextOpIndex++;
            }
        }
        return stripped;
    }

    private record TextOpRecord(int textOpIndex, int lineRunId, String decodedText) {}

    /**
     * Walks PDF page & nested Form XObject streams via PDFStreamEngine so character codes
     * are decoded accurately using each active PDFont's CMap/ToUnicode table.
     */
    private static class TextOperatorCollector extends PDFStreamEngine {
        private final Deque<COSStream> formStack = new ArrayDeque<>();
        private final List<TextOpRecord> pageRecords = new ArrayList<>();
        private final Map<COSStream, List<TextOpRecord>> formRecords = new IdentityHashMap<>();
        private final Map<COSStream, Integer> formTextCounters = new IdentityHashMap<>();
        private int pageTextCounter = 0;
        private int lineRunCounter = 0;

        TextOperatorCollector() {
            addOperator(new BeginText());
            addOperator(new EndText());
            addOperator(new SetFontAndSize());
            addOperator(new MoveText());
            addOperator(new MoveTextSetLeading());
            addOperator(new NextLine());
            addOperator(new ShowText());
            addOperator(new ShowTextAdjusted());
            addOperator(new ShowTextLine());
            addOperator(new ShowTextLineAndSpace());
            addOperator(new DrawObject());
            addOperator(new Save());
            addOperator(new Restore());
        }

        List<TextOpRecord> recordsForStream(COSStream formStream) {
            if (formStream == null) {
                return pageRecords;
            }
            return formRecords.getOrDefault(formStream, Collections.emptyList());
        }

        @Override
        public void showForm(PDFormXObject form) throws IOException {
            COSStream stream = form.getCOSObject();
            formStack.push(stream);
            lineRunCounter++;
            try {
                super.showForm(form);
            } finally {
                formStack.pop();
                lineRunCounter++;
            }
        }

        @Override
        protected void processOperator(Operator operator, List<COSBase> operands) throws IOException {
            String opName = operator.getName();
            if (LINE_BREAK_OPERATORS.contains(opName)) {
                lineRunCounter++;
            }
            if (TEXT_SHOW_OPERATORS.contains(opName)) {
                String decoded = decodeOperands(operands);
                COSStream currentForm = formStack.peek();
                if (currentForm == null) {
                    pageRecords.add(new TextOpRecord(pageTextCounter++, lineRunCounter, decoded));
                } else {
                    int idx = formTextCounters.getOrDefault(currentForm, 0);
                    formTextCounters.put(currentForm, idx + 1);
                    formRecords.computeIfAbsent(currentForm, k -> new ArrayList<>())
                            .add(new TextOpRecord(idx, lineRunCounter, decoded));
                }
            }
            super.processOperator(operator, operands);
        }

        private String decodeOperands(List<COSBase> operands) {
            if (operands == null || operands.isEmpty()) {
                return "";
            }
            PDFont font = getGraphicsState().getTextState().getFont();
            StringBuilder sb = new StringBuilder();
            for (COSBase operand : operands) {
                if (operand instanceof COSString cosStr) {
                    appendDecodedBytes(cosStr.getBytes(), font, sb);
                } else if (operand instanceof COSArray arr) {
                    for (COSBase item : arr) {
                        if (item instanceof COSString cs) {
                            appendDecodedBytes(cs.getBytes(), font, sb);
                        }
                    }
                }
            }
            return sb.toString();
        }

        private void appendDecodedBytes(byte[] bytes, PDFont font, StringBuilder sb) {
            if (bytes == null || bytes.length == 0) {
                return;
            }
            if (font == null) {
                sb.append(new String(bytes, StandardCharsets.ISO_8859_1));
                return;
            }
            try (ByteArrayInputStream in = new ByteArrayInputStream(bytes)) {
                while (in.available() > 0) {
                    int code = font.readCode(in);
                    String unicode = font.toUnicode(code);
                    if (unicode != null) {
                        sb.append(unicode);
                    } else if (code >= 32 && code <= 126) {
                        sb.append((char) code);
                    }
                }
            } catch (IOException e) {
                sb.append(new String(bytes, StandardCharsets.ISO_8859_1));
            }
        }
    }
}

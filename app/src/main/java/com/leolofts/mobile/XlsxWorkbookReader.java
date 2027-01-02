package com.leolofts.mobile;

import android.util.Xml;

import org.json.JSONArray;
import org.json.JSONObject;
import org.xmlpull.v1.XmlPullParser;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.GregorianCalendar;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TimeZone;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

final class XlsxWorkbookReader {
    private static final int MAX_UNCOMPRESSED_BYTES = 48 * 1024 * 1024;
    private static final String OFFICE_REL =
            "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

    private XlsxWorkbookReader() {}

    static JSONObject read(InputStream source) throws Exception {
        Map<String, byte[]> entries = readEntries(source);
        List<String> sharedStrings = parseSharedStrings(entries.get("xl/sharedStrings.xml"));
        Map<String, String> sheetPaths = parseSheetPaths(entries);
        Map<String, List<List<String>>> sheets = new HashMap<>();
        for (Map.Entry<String, String> sheet : sheetPaths.entrySet()) {
            byte[] content = entries.get(sheet.getValue());
            if (content != null) {
                sheets.put(sheet.getKey(), parseSheet(content, sharedStrings));
            }
        }

        JSONObject result = new JSONObject();
        result.put("birds", birds(sheets.get("Sheet1")));
        result.put("pairs", pairs(sheets.get("Pairings")));
        result.put("clutches", clutches(sheets.get("Clutches")));
        result.put("breeds", breeds(sheets.get("Breeds")));
        result.put("bird_types", simpleColumn(sheets.get("Bird Types"), 0));
        result.put("bird_type_ids", birdTypeIds(sheets.get("Bird Types")));
        result.put("statuses", statusColumn(sheets.get("Bird Status")));
        result.put("egg_statuses", simpleColumn(sheets.get("Egg Statuses"), 0));
        result.put("sexes", simpleColumn(sheets.get("Gender"), 0));
        result.put("loft_types", simpleColumn(sheets.get("Loft Types"), 0));
        result.put("loft_statuses", simpleColumn(sheets.get("Loft Statuses"), 0));
        if (sheets.containsKey("Lofts")) {
            result.put("lofts", lofts(sheets.get("Lofts")));
        }
        return result;
    }

    private static Map<String, byte[]> readEntries(InputStream source) throws Exception {
        Map<String, byte[]> entries = new HashMap<>();
        int total = 0;
        try (ZipInputStream zip = new ZipInputStream(source)) {
            ZipEntry entry;
            while ((entry = zip.getNextEntry()) != null) {
                if (entry.isDirectory()) {
                    continue;
                }
                ByteArrayOutputStream output = new ByteArrayOutputStream();
                byte[] buffer = new byte[8192];
                int count;
                while ((count = zip.read(buffer)) != -1) {
                    total += count;
                    if (total > MAX_UNCOMPRESSED_BYTES) {
                        throw new IllegalArgumentException("The workbook is too large to import.");
                    }
                    output.write(buffer, 0, count);
                }
                entries.put(entry.getName(), output.toByteArray());
            }
        }
        if (!entries.containsKey("xl/workbook.xml")) {
            throw new IllegalArgumentException("Select a valid .xlsx workbook.");
        }
        return entries;
    }

    private static List<String> parseSharedStrings(byte[] content) throws Exception {
        List<String> values = new ArrayList<>();
        if (content == null) {
            return values;
        }
        XmlPullParser parser = parser(content);
        StringBuilder current = null;
        boolean insideItem = false;
        int event;
        while ((event = parser.next()) != XmlPullParser.END_DOCUMENT) {
            if (event == XmlPullParser.START_TAG && "si".equals(parser.getName())) {
                current = new StringBuilder();
                insideItem = true;
            } else if (event == XmlPullParser.START_TAG && insideItem && "t".equals(parser.getName())) {
                current.append(parser.nextText());
            } else if (event == XmlPullParser.END_TAG && "si".equals(parser.getName())) {
                values.add(current == null ? "" : current.toString());
                insideItem = false;
            }
        }
        return values;
    }

    private static Map<String, String> parseSheetPaths(Map<String, byte[]> entries) throws Exception {
        byte[] workbookXml = entries.get("xl/workbook.xml");
        byte[] relationshipsXml = entries.get("xl/_rels/workbook.xml.rels");
        if (workbookXml == null || relationshipsXml == null) {
            throw new IllegalArgumentException("Workbook sheet information is missing.");
        }

        Map<String, String> pathsByRelationship = new HashMap<>();
        XmlPullParser relationships = parser(relationshipsXml);
        int event;
        while ((event = relationships.next()) != XmlPullParser.END_DOCUMENT) {
            if (event == XmlPullParser.START_TAG && "Relationship".equals(relationships.getName())) {
                String target = relationships.getAttributeValue(null, "Target");
                String id = relationships.getAttributeValue(null, "Id");
                if (target != null && id != null) {
                    String normalized = target.startsWith("/")
                            ? target.substring(1)
                            : "xl/" + target.replace("../", "");
                    pathsByRelationship.put(id, normalized);
                }
            }
        }

        Map<String, String> sheets = new HashMap<>();
        XmlPullParser workbook = parser(workbookXml);
        while ((event = workbook.next()) != XmlPullParser.END_DOCUMENT) {
            if (event == XmlPullParser.START_TAG && "sheet".equals(workbook.getName())) {
                String name = workbook.getAttributeValue(null, "name");
                String relationship = workbook.getAttributeValue(OFFICE_REL, "id");
                String path = pathsByRelationship.get(relationship);
                if (name != null && path != null) {
                    sheets.put(name, path);
                }
            }
        }
        return sheets;
    }

    private static List<List<String>> parseSheet(byte[] content, List<String> sharedStrings) throws Exception {
        List<List<String>> rows = new ArrayList<>();
        XmlPullParser parser = parser(content);
        List<String> row = null;
        int column = -1;
        String type = "";
        String value = "";
        StringBuilder inline = new StringBuilder();
        int event;
        while ((event = parser.next()) != XmlPullParser.END_DOCUMENT) {
            if (event == XmlPullParser.START_TAG && "row".equals(parser.getName())) {
                row = new ArrayList<>();
            } else if (event == XmlPullParser.START_TAG && "c".equals(parser.getName())) {
                String reference = parser.getAttributeValue(null, "r");
                column = reference == null ? -1 : columnIndex(reference);
                type = parser.getAttributeValue(null, "t");
                value = "";
                inline.setLength(0);
            } else if (event == XmlPullParser.START_TAG && "v".equals(parser.getName())) {
                value = parser.nextText();
            } else if (event == XmlPullParser.START_TAG && "t".equals(parser.getName())) {
                inline.append(parser.nextText());
            } else if (event == XmlPullParser.END_TAG && "c".equals(parser.getName()) && row != null) {
                String cellValue = value;
                if ("s".equals(type) && !value.isEmpty()) {
                    int sharedIndex = Integer.parseInt(value);
                    cellValue = sharedIndex >= 0 && sharedIndex < sharedStrings.size()
                            ? sharedStrings.get(sharedIndex)
                            : "";
                } else if ("inlineStr".equals(type)) {
                    cellValue = inline.toString();
                }
                while (row.size() <= column) {
                    row.add("");
                }
                if (column >= 0) {
                    row.set(column, cellValue);
                }
            } else if (event == XmlPullParser.END_TAG && "row".equals(parser.getName()) && row != null) {
                rows.add(row);
                row = null;
            }
        }
        return rows;
    }

    private static JSONArray birds(List<List<String>> rows) throws Exception {
        JSONArray result = new JSONArray();
        if (rows == null) return result;
        for (int i = 1; i < rows.size(); i++) {
            List<String> row = rows.get(i);
            if (value(row, 0).isEmpty()) continue;
            JSONObject bird = new JSONObject();
            bird.put("id", valueOr(row, 10, java.util.UUID.randomUUID().toString()));
            bird.put("name", value(row, 0));
            bird.put("dob", excelDate(value(row, 1)));
            bird.put("address", value(row, 2));
            bird.put("sex", value(row, 3));
            bird.put("breed", value(row, 6));
            bird.put("ringid", value(row, 7));
            bird.put("color", value(row, 8));
            bird.put("club_name", value(row, 9));
            bird.put("parent_pair_id", value(row, 11));
            bird.put("bird_status", value(row, 12));
            bird.put("bird_type", value(row, 13));
            bird.put("loft_id", value(row, 14));
            bird.put("unique_id", value(row, 15));
            bird.put("breed_id", value(row, 16));
            bird.put("bird_type_id", value(row, 17));
            bird.put("pattern", value(row, 18));
            bird.put("photo", "");
            result.put(bird);
        }
        return result;
    }

    private static JSONArray pairs(List<List<String>> rows) throws Exception {
        JSONArray result = new JSONArray();
        if (rows == null) return result;
        for (int i = 1; i < rows.size(); i++) {
            List<String> row = rows.get(i);
            if (value(row, 0).isEmpty()) continue;
            JSONObject pair = new JSONObject();
            pair.put("id", value(row, 0));
            pair.put("male_id", value(row, 1));
            pair.put("female_id", value(row, 2));
            pair.put("breed", value(row, 3));
            pair.put("paired_at", excelDate(value(row, 4)));
            pair.put("unpaired_at", excelDate(value(row, 5)));
            pair.put("bird_type", value(row, 6));
            pair.put("loft_id", value(row, 7));
            pair.put("unique_id", value(row, 8));
            String history = value(row, 9);
            pair.put("history", history.isEmpty() ? new JSONArray() : new JSONArray(history));
            pair.put("is_foster", Boolean.parseBoolean(value(row, 10)));
            result.put(pair);
        }
        return result;
    }

    private static JSONArray clutches(List<List<String>> rows) throws Exception {
        JSONArray result = new JSONArray();
        if (rows == null) return result;
        for (int i = 1; i < rows.size(); i++) {
            List<String> row = rows.get(i);
            if (value(row, 0).isEmpty() || value(row, 2).isEmpty()) continue;
            JSONObject egg = new JSONObject();
            egg.put("clutch_id", value(row, 0));
            egg.put("pair_id", value(row, 1));
            egg.put("egg_id", value(row, 2));
            egg.put("laid_date", excelDate(value(row, 3)));
            egg.put("status", value(row, 4));
            egg.put("hatched_date", excelDate(value(row, 5)));
            egg.put("chick_bird_id", value(row, 6));
            egg.put("egg_code", value(row, 7));
            egg.put("clutch_code", value(row, 8));
            egg.put("comment", value(row, 9));
            egg.put("foster_pair_id", value(row, 10));
            egg.put("foster_egg_id", value(row, 11));
            egg.put("fostered_from_pair_id", value(row, 12));
            egg.put("fostered_from_egg_id", value(row, 13));
            result.put(egg);
        }
        return result;
    }

    private static JSONArray breeds(List<List<String>> rows) throws Exception {
        JSONArray result = new JSONArray();
        if (rows == null) return result;
        for (int i = 1; i < rows.size(); i++) {
            List<String> row = rows.get(i);
            if (value(row, 0).isEmpty()) continue;
            JSONObject breed = new JSONObject();
            breed.put("name", value(row, 0));
            breed.put("id", value(row, 1));
            breed.put("bird_type", valueOr(row, 2, "Pigeons"));
            result.put(breed);
        }
        return result;
    }

    private static JSONArray lofts(List<List<String>> rows) throws Exception {
        JSONArray result = new JSONArray();
        if (rows == null) return result;
        for (int i = 1; i < rows.size(); i++) {
            List<String> row = rows.get(i);
            if (value(row, 0).isEmpty()) continue;
            JSONObject loft = new JSONObject();
            loft.put("id", value(row, 0));
            loft.put("name", value(row, 1));
            loft.put("loft_id", value(row, 2));
            loft.put("loft_type", value(row, 3));
            loft.put("material", value(row, 4));
            loft.put("location", value(row, 5));
            loft.put("possession_date", excelDate(value(row, 6)));
            loft.put("loft_status", value(row, 7));
            loft.put("comment", value(row, 8));
            loft.put("multi_birds_allowed", Boolean.parseBoolean(value(row, 9)));
            result.put(loft);
        }
        return result;
    }

    private static JSONObject birdTypeIds(List<List<String>> rows) throws Exception {
        JSONObject result = new JSONObject();
        if (rows == null) return result;
        for (int i = 1; i < rows.size(); i++) {
            String name = value(rows.get(i), 0);
            String id = value(rows.get(i), 1);
            if (!name.isEmpty() && !id.isEmpty()) result.put(name, id);
        }
        return result;
    }

    private static JSONArray simpleColumn(List<List<String>> rows, int column) throws Exception {
        JSONArray result = new JSONArray();
        if (rows == null) return result;
        for (int i = 1; i < rows.size(); i++) {
            String value = value(rows.get(i), column);
            if (!value.isEmpty()) result.put(value);
        }
        return result;
    }

    private static JSONArray statusColumn(List<List<String>> rows) throws Exception {
        JSONArray result = new JSONArray();
        if (rows == null) return result;
        int firstDataRow = "Status".equalsIgnoreCase(value(rows.get(0), 0))
                || "Bird Status".equalsIgnoreCase(value(rows.get(0), 0)) ? 1 : 0;
        for (int i = firstDataRow; i < rows.size(); i++) {
            String value = value(rows.get(i), 0);
            if (!value.isEmpty()) result.put(value);
        }
        return result;
    }

    private static XmlPullParser parser(byte[] content) throws Exception {
        XmlPullParser parser = Xml.newPullParser();
        parser.setFeature(XmlPullParser.FEATURE_PROCESS_DOCDECL, false);
        parser.setInput(new ByteArrayInputStream(content), "UTF-8");
        return parser;
    }

    private static int columnIndex(String reference) {
        int result = 0;
        for (int i = 0; i < reference.length(); i++) {
            char character = reference.charAt(i);
            if (character < 'A' || character > 'Z') break;
            result = result * 26 + character - 'A' + 1;
        }
        return result - 1;
    }

    private static String value(List<String> row, int column) {
        return row != null && column >= 0 && column < row.size() ? row.get(column).trim() : "";
    }

    private static String valueOr(List<String> row, int column, String fallback) {
        String value = value(row, column);
        return value.isEmpty() ? fallback : value;
    }

    private static String excelDate(String value) {
        try {
            double serial = Double.parseDouble(value);
            if (!Double.isFinite(serial) || serial < -100000 || serial > 3000000) return value;
            Calendar date = new GregorianCalendar(TimeZone.getTimeZone("UTC"), Locale.US);
            date.clear();
            date.set(1899, Calendar.DECEMBER, 30);
            date.add(Calendar.DAY_OF_MONTH, (int) Math.round(serial));
            SimpleDateFormat formatter = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            formatter.setTimeZone(TimeZone.getTimeZone("UTC"));
            return formatter.format(date.getTime());
        } catch (RuntimeException ignored) {
            return value;
        }
    }
}

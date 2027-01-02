package com.leolofts.mobile;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

final class XlsxWorkbookWriter {
    private static final String MAIN_NS =
            "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
    private static final String REL_NS =
            "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

    private XlsxWorkbookWriter() {}

    static void write(JSONObject data, OutputStream destination) throws Exception {
        List<Sheet> sheets = new ArrayList<>();
        sheets.add(new Sheet("Sheet1", birds(data)));
        sheets.add(new Sheet("Pairings", pairs(data.optJSONArray("pairs"))));
        sheets.add(new Sheet("Clutches", clutches(data.optJSONArray("clutches"))));
        sheets.add(new Sheet("Breeds", breeds(data.optJSONArray("breeds"))));
        sheets.add(new Sheet("Bird Types", birdTypes(data)));
        sheets.add(new Sheet("Bird Status", namedValues(data.optJSONArray("statuses"), "Status")));
        sheets.add(new Sheet("Egg Statuses", namedValues(data.optJSONArray("eggStatuses"), "Egg Status")));
        sheets.add(new Sheet("Gender", namedValues(data.optJSONArray("sexes"), "Gender")));
        sheets.add(new Sheet("Lofts", lofts(data.optJSONArray("lofts"))));
        sheets.add(new Sheet("Loft Types", namedValues(data.optJSONArray("loftTypes"), "Loft Type")));
        sheets.add(new Sheet("Loft Statuses", namedValues(data.optJSONArray("loftStatuses"), "Loft Status")));

        try (ZipOutputStream zip = new ZipOutputStream(destination, StandardCharsets.UTF_8)) {
            entry(zip, "[Content_Types].xml", contentTypes(sheets.size()));
            entry(zip, "_rels/.rels", rootRelationships());
            entry(zip, "xl/workbook.xml", workbook(sheets));
            entry(zip, "xl/_rels/workbook.xml.rels", workbookRelationships(sheets.size()));
            for (int i = 0; i < sheets.size(); i++) {
                entry(zip, "xl/worksheets/sheet" + (i + 1) + ".xml", worksheet(sheets.get(i).rows));
            }
        }
    }

    private static List<List<String>> birds(JSONObject data) throws Exception {
        JSONArray records = data.optJSONArray("birds");
        JSONArray breeds = data.optJSONArray("breeds");
        JSONObject typeIds = data.optJSONObject("birdTypeIds");
        List<List<String>> rows = new ArrayList<>();
        rows.add(Arrays.asList("Name", "Date of Birth", "Address", "Sex", "Photo", "Reserved",
                "Breed", "Ring ID", "Color", "Club Name", "Internal Bird Key", "Parent Pair Key",
                "Bird Status", "Bird Type", "Loft ID", "Unique Bird ID", "Breed ID", "Bird Type ID", "Pattern"));
        for (int i = 0; records != null && i < records.length(); i++) {
            JSONObject item = records.getJSONObject(i);
            rows.add(Arrays.asList(
                    value(item, "name"), value(item, "dob"), value(item, "address"), value(item, "sex"),
                    "", "", value(item, "breed"), value(item, "ringid"), value(item, "color"),
                    value(item, "club_name"), value(item, "id"), value(item, "parent_pair_id"),
                    value(item, "bird_status"), value(item, "bird_type"), value(item, "loft_id"),
                    value(item, "unique_id"), breedId(breeds, value(item, "breed"), value(item, "bird_type")),
                    typeIds == null ? "" : typeIds.optString(value(item, "bird_type"), ""),
                    value(item, "pattern")
            ));
        }
        return rows;
    }

    private static List<List<String>> pairs(JSONArray records) throws Exception {
        List<List<String>> rows = new ArrayList<>();
        rows.add(Arrays.asList("Internal Pair Key", "Male Bird Key", "Female Bird Key", "Breed",
                "Paired At", "Unpaired At", "Bird Type", "Loft ID", "Unique Pair ID", "History",
                "Is Foster Pair"));
        for (int i = 0; records != null && i < records.length(); i++) {
            JSONObject item = records.getJSONObject(i);
            rows.add(Arrays.asList(
                    value(item, "id"), value(item, "male_id"), value(item, "female_id"),
                    value(item, "breed"), value(item, "paired_at"), value(item, "unpaired_at"),
                    value(item, "bird_type"), value(item, "loft_id"), value(item, "unique_id"),
                    item.optJSONArray("history") == null ? "[]" : item.optJSONArray("history").toString(),
                    item.optBoolean("is_foster", false) ? "true" : "false"
            ));
        }
        return rows;
    }

    private static List<List<String>> clutches(JSONArray records) throws Exception {
        List<List<String>> rows = new ArrayList<>();
        rows.add(Arrays.asList("Clutch Key", "Pair Key", "Egg Key", "Laid Date", "Status",
                "Hatched Date", "Chick Bird Key", "Egg Code", "Clutch Code", "Comment",
                "Foster Pair Key", "Foster Egg Key", "Fostered From Pair Key", "Fostered From Egg Key"));
        for (int i = 0; records != null && i < records.length(); i++) {
            JSONObject clutch = records.getJSONObject(i);
            JSONArray eggs = clutch.optJSONArray("eggs");
            for (int j = 0; eggs != null && j < eggs.length(); j++) {
                JSONObject egg = eggs.getJSONObject(j);
                rows.add(Arrays.asList(
                        value(clutch, "id"), value(clutch, "pair_id"), value(egg, "id"),
                        value(egg, "laid_date"), value(egg, "status"), value(egg, "hatched_date"),
                        value(egg, "chick_bird_id"), value(egg, "code"), value(clutch, "code"),
                        value(egg, "comment"), value(egg, "foster_pair_id"), value(egg, "foster_egg_id"),
                        value(egg, "fostered_from_pair_id"), value(egg, "fostered_from_egg_id")
                ));
            }
        }
        return rows;
    }

    private static List<List<String>> breeds(JSONArray records) throws Exception {
        List<List<String>> rows = new ArrayList<>();
        rows.add(Arrays.asList("Breed", "Breed ID", "Bird Type"));
        for (int i = 0; records != null && i < records.length(); i++) {
            JSONObject item = records.getJSONObject(i);
            rows.add(Arrays.asList(value(item, "name"), value(item, "id"), value(item, "bird_type")));
        }
        return rows;
    }

    private static List<List<String>> birdTypes(JSONObject data) throws Exception {
        List<List<String>> rows = new ArrayList<>();
        rows.add(Arrays.asList("Bird Type", "Bird Type ID"));
        JSONArray types = data.optJSONArray("birdTypes");
        JSONObject typeIds = data.optJSONObject("birdTypeIds");
        for (int i = 0; types != null && i < types.length(); i++) {
            String name = types.getString(i);
            rows.add(Arrays.asList(name, typeIds == null ? "" : typeIds.optString(name, "")));
        }
        return rows;
    }

    private static String breedId(JSONArray breeds, String name, String type) throws Exception {
        for (int i = 0; breeds != null && i < breeds.length(); i++) {
            JSONObject item = breeds.getJSONObject(i);
            if (name.equals(item.optString("name", "")) && type.equals(item.optString("bird_type", ""))) {
                return value(item, "id");
            }
        }
        return "";
    }

    private static List<List<String>> lofts(JSONArray records) throws Exception {
        List<List<String>> rows = new ArrayList<>();
        rows.add(Arrays.asList("Internal Loft Key", "Name", "Loft ID", "Loft Type", "Material",
                "Location", "Possession Date", "Loft Status", "Comment", "Multi Birds Allowed"));
        for (int i = 0; records != null && i < records.length(); i++) {
            JSONObject item = records.getJSONObject(i);
            rows.add(Arrays.asList(
                    value(item, "id"), value(item, "name"), value(item, "loft_id"),
                    value(item, "loft_type"), value(item, "material"), value(item, "location"),
                    value(item, "possession_date"), value(item, "loft_status"), value(item, "comment"),
                    Boolean.toString(item.optBoolean("multi_birds_allowed", false))
            ));
        }
        return rows;
    }

    private static List<List<String>> namedValues(JSONArray values, String heading) throws Exception {
        List<List<String>> rows = new ArrayList<>();
        rows.add(Arrays.asList(heading));
        for (int i = 0; values != null && i < values.length(); i++) {
            rows.add(Arrays.asList(values.getString(i)));
        }
        return rows;
    }

    private static String value(JSONObject object, String key) {
        return object == null || object.isNull(key) ? "" : object.optString(key, "");
    }

    private static String contentTypes(int sheetCount) {
        StringBuilder xml = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
                .append("<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">")
                .append("<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>")
                .append("<Default Extension=\"xml\" ContentType=\"application/xml\"/>")
                .append("<Override PartName=\"/xl/workbook.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\"/>");
        for (int i = 1; i <= sheetCount; i++) {
            xml.append("<Override PartName=\"/xl/worksheets/sheet").append(i)
                    .append(".xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>");
        }
        return xml.append("</Types>").toString();
    }

    private static String rootRelationships() {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
                + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
                + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"xl/workbook.xml\"/>"
                + "</Relationships>";
    }

    private static String workbook(List<Sheet> sheets) {
        StringBuilder xml = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
                .append("<workbook xmlns=\"").append(MAIN_NS).append("\" xmlns:r=\"").append(REL_NS).append("\"><sheets>");
        for (int i = 0; i < sheets.size(); i++) {
            xml.append("<sheet name=\"").append(xmlEscape(sheets.get(i).name)).append("\" sheetId=\"")
                    .append(i + 1).append("\" r:id=\"rId").append(i + 1).append("\"/>");
        }
        return xml.append("</sheets></workbook>").toString();
    }

    private static String workbookRelationships(int sheetCount) {
        StringBuilder xml = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
                .append("<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">");
        for (int i = 1; i <= sheetCount; i++) {
            xml.append("<Relationship Id=\"rId").append(i)
                    .append("\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet")
                    .append(i).append(".xml\"/>");
        }
        return xml.append("</Relationships>").toString();
    }

    private static String worksheet(List<List<String>> rows) {
        StringBuilder xml = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
                .append("<worksheet xmlns=\"").append(MAIN_NS).append("\"><sheetData>");
        for (int rowIndex = 0; rowIndex < rows.size(); rowIndex++) {
            xml.append("<row r=\"").append(rowIndex + 1).append("\">");
            List<String> row = rows.get(rowIndex);
            for (int column = 0; column < row.size(); column++) {
                String value = row.get(column);
                if (value == null || value.isEmpty()) continue;
                String reference = columnName(column) + (rowIndex + 1);
                xml.append("<c r=\"").append(reference).append("\" t=\"inlineStr\"><is><t xml:space=\"preserve\">")
                        .append(xmlEscape(value)).append("</t></is></c>");
            }
            xml.append("</row>");
        }
        return xml.append("</sheetData></worksheet>").toString();
    }

    private static String columnName(int column) {
        StringBuilder name = new StringBuilder();
        int value = column + 1;
        while (value > 0) {
            value--;
            name.insert(0, (char) ('A' + value % 26));
            value /= 26;
        }
        return name.toString();
    }

    private static String xmlEscape(String value) {
        StringBuilder result = new StringBuilder(value.length());
        for (int i = 0; i < value.length(); i++) {
            char character = value.charAt(i);
            if (character == '&') result.append("&amp;");
            else if (character == '<') result.append("&lt;");
            else if (character == '>') result.append("&gt;");
            else if (character == '"') result.append("&quot;");
            else if (character == '\'') result.append("&apos;");
            else if (character == '\t' || character == '\n' || character == '\r' || character >= 0x20) {
                result.append(character);
            }
        }
        return result.toString();
    }

    private static void entry(ZipOutputStream zip, String name, String content) throws IOException {
        zip.putNextEntry(new ZipEntry(name));
        zip.write(content.getBytes(StandardCharsets.UTF_8));
        zip.closeEntry();
    }

    private static final class Sheet {
        final String name;
        final List<List<String>> rows;

        Sheet(String name, List<List<String>> rows) {
            this.name = name;
            this.rows = rows;
        }
    }
}

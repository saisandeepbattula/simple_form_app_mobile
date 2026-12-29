package com.leolofts.mobile;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.ContentValues;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextPaint;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.MultiFormatWriter;
import com.google.zxing.WriterException;
import com.google.zxing.common.BitMatrix;
import com.journeyapps.barcodescanner.ScanContract;
import com.journeyapps.barcodescanner.ScanOptions;

import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.EnumMap;
import java.util.Map;

public final class MainActivity extends ComponentActivity {
    private static final int REQUEST_IMPORT_WORKBOOK = 17;
    private static final int REQUEST_EXPORT_WORKBOOK = 18;
    private WebView webView;
    private ValueCallback<Uri[]> imageChooserCallback;
    private String pendingWorkbookJson;
    private String pendingCodeText;
    private BarcodeFormat pendingCodeFormat;
    private boolean pendingCodeCaption = true;
    private ActivityResultLauncher<ScanOptions> barcodeScanner;
    private ActivityResultLauncher<String> storagePermissionLauncher;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        barcodeScanner = registerForActivityResult(new ScanContract(), result -> {
            if (webView == null) return;
            if (result.getContents() == null) {
                webView.evaluateJavascript("window.onBarcodeScanCancelled()", null);
                return;
            }
            webView.evaluateJavascript(
                    "window.onBarcodeScanned(" + JSONObject.quote(result.getContents()) + ")",
                    null
            );
        });
        storagePermissionLauncher = registerForActivityResult(
                new ActivityResultContracts.RequestPermission(),
                granted -> {
                    String text = pendingCodeText;
                    BarcodeFormat format = pendingCodeFormat;
                    boolean includeCaption = pendingCodeCaption;
                    pendingCodeText = null;
                    pendingCodeFormat = null;
                    pendingCodeCaption = true;
                    if (text == null || format == null) return;
                    if (granted) {
                        writeCodeToGallery(text, format, includeCaption);
                    } else {
                        showToast("Storage permission is needed to save the image to Gallery.");
                    }
                }
        );
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat insetsController =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        insetsController.setAppearanceLightStatusBars(false);
        insetsController.setAppearanceLightNavigationBars(false);
        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, android.webkit.WebResourceRequest request) {
                Uri uri = request.getUrl();
                return !"file".equals(uri.getScheme())
                        || uri.getPath() == null
                        || !uri.getPath().startsWith("/android_asset/");
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !url.startsWith("file:///android_asset/");
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView view,
                    ValueCallback<Uri[]> callback,
                    FileChooserParams params
            ) {
                if (imageChooserCallback != null) {
                    imageChooserCallback.onReceiveValue(null);
                }
                imageChooserCallback = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("image/*");
                startActivityForResult(intent, REQUEST_IMPORT_WORKBOOK);
                return true;
            }
        });
        webView.addJavascriptInterface(new AppBridge(), "AndroidBridge");
        setContentView(webView);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                webView.evaluateJavascript("window.handleAndroidBack()", result -> {
                    if (!"true".equals(result)) finish();
                });
            }
        });
        if (savedInstanceState == null) {
            webView.loadUrl("file:///android_asset/index.html");
        } else {
            webView.restoreState(savedInstanceState);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (imageChooserCallback != null) {
            Uri selected = resultCode == RESULT_OK && data != null ? data.getData() : null;
            imageChooserCallback.onReceiveValue(selected == null ? null : new Uri[]{selected});
            imageChooserCallback = null;
            return;
        }
        if (requestCode != REQUEST_IMPORT_WORKBOOK || resultCode != RESULT_OK || data == null) {
            if (requestCode == REQUEST_EXPORT_WORKBOOK) {
                if (resultCode != RESULT_OK || data == null || data.getData() == null) {
                    pendingWorkbookJson = null;
                    return;
                }
                Uri destination = data.getData();
                try (OutputStream output = getContentResolver().openOutputStream(destination)) {
                    if (output == null) {
                        throw new IllegalStateException("The selected file could not be opened.");
                    }
                    XlsxWorkbookWriter.write(new JSONObject(pendingWorkbookJson), output);
                    webView.evaluateJavascript("window.showExportMessage('Excel workbook saved.')", null);
                } catch (Exception error) {
                    String message = JSONObject.quote(
                            error.getMessage() == null ? "Could not save the Excel workbook." : error.getMessage()
                    );
                    webView.evaluateJavascript("window.showExportMessage(" + message + ")", null);
                } finally {
                    pendingWorkbookJson = null;
                }
            }
            return;
        }
        Uri uri = data.getData();
        if (uri == null) {
            return;
        }
        try (InputStream input = getContentResolver().openInputStream(uri)) {
            if (input == null) {
                throw new IllegalStateException("The selected workbook could not be opened.");
            }
            JSONObject workbookData = XlsxWorkbookReader.read(input);
            String quotedJson = JSONObject.quote(workbookData.toString());
            webView.evaluateJavascript("window.receiveWorkbook(" + quotedJson + ")", null);
        } catch (Exception error) {
            String message = JSONObject.quote(
                    error.getMessage() == null ? "Could not read the selected workbook." : error.getMessage()
            );
            webView.evaluateJavascript("window.showImportError(" + message + ")", null);
        }
    }

    private final class AppBridge {
        @JavascriptInterface
        public void generateCode(String format, String text) {
            BarcodeFormat barcodeFormat;
            if ("QR_CODE".equals(format)) {
                barcodeFormat = BarcodeFormat.QR_CODE;
            } else if ("CODE_128".equals(format)) {
                barcodeFormat = BarcodeFormat.CODE_128;
            } else {
                runOnUiThread(() -> showToast("Choose QR or Barcode."));
                return;
            }
            runOnUiThread(() -> saveSelectedCode(text, barcodeFormat, true));
        }

        @JavascriptInterface
        public void generateLoftQr(String text) {
            runOnUiThread(() -> saveSelectedCode(text, BarcodeFormat.QR_CODE, false));
        }

        @JavascriptInterface
        public void chooseWorkbook() {
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
                startActivityForResult(intent, REQUEST_IMPORT_WORKBOOK);
            });
        }

        @JavascriptInterface
        public void createWorkbook(String json) {
            runOnUiThread(() -> {
                pendingWorkbookJson = json;
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
                intent.putExtra(Intent.EXTRA_TITLE, "LeoLoftsData.xlsx");
                try {
                    startActivityForResult(intent, REQUEST_EXPORT_WORKBOOK);
                } catch (Exception error) {
                    pendingWorkbookJson = null;
                    String message = JSONObject.quote(
                            error.getMessage() == null ? "Could not open a destination for the workbook." : error.getMessage()
                    );
                    webView.evaluateJavascript("window.showExportMessage(" + message + ")", null);
                }
            });
        }

        @JavascriptInterface
        public void scanBarcode() {
            runOnUiThread(() -> {
                ScanOptions options = new ScanOptions();
                options.setDesiredBarcodeFormats(ScanOptions.ALL_CODE_TYPES);
                options.setPrompt("Scan a barcode or QR code");
                options.setBeepEnabled(false);
                options.setOrientationLocked(true);
                try {
                    barcodeScanner.launch(options);
                } catch (ActivityNotFoundException error) {
                    webView.evaluateJavascript(
                            "window.showBarcodeScanError(" + JSONObject.quote("Could not start the barcode scanner.") + ")",
                            null
                    );
                }
            });
        }
    }

    private void saveSelectedCode(String text, BarcodeFormat format, boolean includeCaption) {
        String content = text == null ? "" : text;
        if (content.trim().isEmpty()) {
            showToast("Select some text first.");
            return;
        }
        if (android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.Q
                && ContextCompat.checkSelfPermission(this, Manifest.permission.WRITE_EXTERNAL_STORAGE)
                != PackageManager.PERMISSION_GRANTED) {
            pendingCodeText = content;
            pendingCodeFormat = format;
            pendingCodeCaption = includeCaption;
            storagePermissionLauncher.launch(Manifest.permission.WRITE_EXTERNAL_STORAGE);
            return;
        }
        writeCodeToGallery(content, format, includeCaption);
    }

    private void writeCodeToGallery(String content, BarcodeFormat format, boolean includeCaption) {
        int width = format == BarcodeFormat.QR_CODE ? 768 : 1200;
        int codeHeight = format == BarcodeFormat.QR_CODE ? 768 : 480;
        Bitmap bitmap = null;
        Uri imageUri = null;
        try {
            Map<EncodeHintType, Object> hints = new EnumMap<>(EncodeHintType.class);
            hints.put(EncodeHintType.CHARACTER_SET, "UTF-8");
            hints.put(EncodeHintType.MARGIN, format == BarcodeFormat.QR_CODE ? 4 : 10);
            BitMatrix matrix = new MultiFormatWriter().encode(content, format, width, codeHeight, hints);
            StaticLayout caption = null;
            int captionTop = codeHeight + 12;
            int imageHeight = codeHeight;
            if (includeCaption) {
                TextPaint captionPaint = new TextPaint(Paint.ANTI_ALIAS_FLAG);
                captionPaint.setColor(Color.BLACK);
                captionPaint.setTextSize(18f);
                caption = StaticLayout.Builder
                        .obtain(content, 0, content.length(), captionPaint, width - 32)
                        .setAlignment(Layout.Alignment.ALIGN_CENTER)
                        .setIncludePad(true)
                        .setBreakStrategy(Layout.BREAK_STRATEGY_HIGH_QUALITY)
                        .build();
                imageHeight = captionTop + caption.getHeight() + 16;
            }
            bitmap = Bitmap.createBitmap(width, imageHeight, Bitmap.Config.ARGB_8888);
            Canvas canvas = new Canvas(bitmap);
            canvas.drawColor(Color.WHITE);
            int[] pixels = new int[width * codeHeight];
            for (int y = 0; y < codeHeight; y++) {
                for (int x = 0; x < width; x++) {
                    pixels[y * width + x] = matrix.get(x, y) ? Color.BLACK : Color.WHITE;
                }
            }
            bitmap.setPixels(pixels, 0, width, 0, 0, width, codeHeight);
            if (caption != null) {
                canvas.save();
                canvas.translate(16, captionTop);
                caption.draw(canvas);
                canvas.restore();
            }

            String codeType = format == BarcodeFormat.QR_CODE ? "QR" : "Barcode";
            String filename = "LeoLofts_" + codeType + "_" + System.currentTimeMillis() + ".png";
            ContentValues values = new ContentValues();
            values.put(MediaStore.Images.Media.DISPLAY_NAME, filename);
            values.put(MediaStore.Images.Media.TITLE, filename);
            values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
            if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.Q) {
                values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/LeoLofts");
                values.put(MediaStore.Images.Media.IS_PENDING, 1);
            }
            imageUri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
            if (imageUri == null) {
                throw new IOException("Gallery did not create an image entry.");
            }
            try (OutputStream output = getContentResolver().openOutputStream(imageUri)) {
                if (output == null || !bitmap.compress(Bitmap.CompressFormat.PNG, 100, output)) {
                    throw new IOException("Could not write the generated image.");
                }
            }
            if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.Q) {
                ContentValues ready = new ContentValues();
                ready.put(MediaStore.Images.Media.IS_PENDING, 0);
                if (getContentResolver().update(imageUri, ready, null, null) == 0) {
                    throw new IOException("Could not publish the image to Gallery.");
                }
            }
            showToast(codeType + " saved to Pictures/LeoLofts.");
        } catch (WriterException error) {
            if (imageUri != null) getContentResolver().delete(imageUri, null, null);
            showToast("Could not encode the selected text as this code type.");
        } catch (IOException | SecurityException error) {
            if (imageUri != null) getContentResolver().delete(imageUri, null, null);
            showToast("Could not save the generated image to Gallery.");
        } finally {
            if (bitmap != null) bitmap.recycle();
        }
    }

    private void showToast(String message) {
        Toast.makeText(this, message, Toast.LENGTH_SHORT).show();
    }
}

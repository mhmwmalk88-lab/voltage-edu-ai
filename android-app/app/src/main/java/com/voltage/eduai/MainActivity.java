package com.voltage.eduai;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.Gravity;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import com.chaquo.python.Python;
import com.chaquo.python.android.AndroidPlatform;
import com.chaquo.python.PyObject;

import java.util.HashMap;
import java.util.Locale;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {

    private final Handler handler = new Handler(Looper.getMainLooper());

    private WebView webView;
    private TextToSpeech tts;

    private boolean pageLoaded = false;
    private boolean ttsReady = false;
    private boolean immersiveMode = false;
    private boolean orientationSaved = false;
    private boolean speechPaused = false;

    private int attempts = 0;
    private int previousOrientation;

    private String activeText = "";
    private String activeId = "";
    private static final int EXPORT_LOG_REQUEST = 7412;

    private int lastSpeechPosition = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        SharedPreferences prefs =
            getSharedPreferences("voltage_settings", MODE_PRIVATE);

        String savedKey = prefs.getString("gemini_key", "");

        if (savedKey.isEmpty()) {
            askForKey(prefs);
        } else {
            startApplication(savedKey);
        }
    }

    private void askForKey(SharedPreferences prefs) {
        EditText input = new EditText(this);
        input.setSingleLine(true);
        input.setHint("Gemini API Key");
        input.setInputType(129);

        new AlertDialog.Builder(this)
            .setTitle("VOLTAGE EDU AI")
            .setMessage("أدخل مفتاح Gemini لتفعيل الشرح بالذكاء الاصطناعي. يمكنك المتابعة بدونه.")
            .setView(input)
            .setCancelable(false)
            .setPositiveButton("حفظ وتشغيل", (dialog, which) -> {
                String key = input.getText().toString().trim();
                prefs.edit().putString("gemini_key", key).apply();
                startApplication(key);
            })
            .setNegativeButton("تشغيل بدون AI", (dialog, which) -> {
                startApplication("");
            })
            .show();
    }

    private void startApplication(String apiKey) {
        showSplash();

        try {
            if (!Python.isStarted()) {
                Python.start(new AndroidPlatform(this));
            }

            Python py = Python.getInstance();

            PyObject environment = py.getModule("os").get("environ");

            environment.callAttr("__setitem__", "VOLTAGE_DATA_DIR",
                getFilesDir().getAbsolutePath());

            if (!apiKey.isEmpty()) {
                environment.callAttr("__setitem__", "GEMINI_API_KEY", apiKey);
            }

            new Thread(() -> {
                try {
                    py.getModule("app").callAttr("start_server");
                } catch (Exception e) {
                    android.util.Log.e("VOLTAGE_EDU", "Flask startup failed", e);
                    handler.post(() -> Toast.makeText(this,
                        "تعذر تشغيل السيرفر: " + e.getMessage(),
                        Toast.LENGTH_LONG).show());
                }
            }).start();

            handler.postDelayed(this::openLocalApp, 1800);

        } catch (Exception e) {
            Toast.makeText(this,
                "Python startup error: " + e.getMessage(),
                Toast.LENGTH_LONG).show();
        }
    }

    private void showSplash() {
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setGravity(Gravity.CENTER);
        layout.setBackgroundColor(Color.rgb(7, 18, 37));

        android.widget.ImageView logo = new android.widget.ImageView(this);
        logo.setImageResource(R.drawable.voltage_logo);
        logo.setScaleType(android.widget.ImageView.ScaleType.FIT_CENTER);

        LinearLayout.LayoutParams logoParams =
            new LinearLayout.LayoutParams(240, 240);
        logoParams.bottomMargin = 18;

        layout.addView(logo, logoParams);

        TextView title = new TextView(this);
        title.setText("VOLTAGE EDU AI");
        title.setTextColor(Color.rgb(0, 229, 255));
        title.setTextSize(27);
        title.setTypeface(Typeface.DEFAULT_BOLD);

        TextView subtitle = new TextView(this);
        subtitle.setText("YOUR SMART LEARNING EXPERIENCE");
        subtitle.setTextColor(Color.LTGRAY);
        subtitle.setTextSize(11);
        subtitle.setGravity(Gravity.CENTER);
        subtitle.setPadding(0, 12, 0, 25);

        ProgressBar progress = new ProgressBar(this);
        progress.setIndeterminate(true);

        layout.addView(title);
        layout.addView(subtitle);
        layout.addView(progress);

        setContentView(layout);
    }

    private void openLocalApp() {
        if (isFinishing()) return;

        webView = new WebView(this);

        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setDatabaseEnabled(true);

        webView.addJavascriptInterface(new AndroidBridge(), "VoltageAndroid");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                pageLoaded = true;
            }

            @Override
            public void onReceivedError(
                WebView view,
                WebResourceRequest request,
                WebResourceError error
            ) {
                if (request.isForMainFrame() && !pageLoaded) {
                    retryLoading();
                }
            }
        });

        setContentView(webView);
        initializeTTS();
        retryLoading();
    }

    private void initializeTTS() {
        tts = new TextToSpeech(this, status -> {
            if (status != TextToSpeech.SUCCESS) {
                showTTSMessage("تعذر تشغيل محرك الصوت في الجهاز");
                return;
            }

            int result = tts.setLanguage(new Locale("ar", "EG"));

            if (result == TextToSpeech.LANG_MISSING_DATA ||
                result == TextToSpeech.LANG_NOT_SUPPORTED) {

                result = tts.setLanguage(new Locale("ar"));
            }

            if (result == TextToSpeech.LANG_MISSING_DATA ||
                result == TextToSpeech.LANG_NOT_SUPPORTED) {

                showTTSMessage("حمّل بيانات الصوت العربي من إعدادات تحويل النص إلى كلام");
                return;
            }

            tts.setSpeechRate(0.91f);
            tts.setPitch(1.0f);
            ttsReady = true;

            tts.setOnUtteranceProgressListener(
                new UtteranceProgressListener() {

                    @Override
                    public void onStart(String id) {
                        String value = id.replace("voltage:", "");
                        runJs("window.__voltageAndroidSpeechStart(" + value + ")");
                    }

                    @Override
                    public void onDone(String id) {
                        String value = id.replace("voltage:", "");
                        runJs("window.__voltageAndroidSpeechDone(" + value + ")");
                    }

                    @Override
                    public void onError(String id) {
                        String value = id.replace("voltage:", "");
                        runJs("window.__voltageAndroidSpeechError(" + value + ")");
                    }

                    @Override
                    public void onRangeStart(
                        String id,
                        int start,
                        int end,
                        int frame
                    ) {
                        String value = id.replace("voltage:", "");

                        if (id.equals(activeId)) {
                            lastSpeechPosition = start;
                        }

                        runJs("window.__voltageAndroidSpeechBoundary(" +
                            value + "," + start + ")");
                    }
                }
            );
        });
    }

    private void showTTSMessage(String message) {
        handler.post(() ->
            Toast.makeText(this, message, Toast.LENGTH_LONG).show()
        );
    }

    private void runJs(String code) {
        handler.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript(code, null);
            }
        });
    }

    private void speakFrom(int position) {
        if (!ttsReady || tts == null || activeId.isEmpty()) return;

        if (position < 0) position = 0;
        if (position > activeText.length()) position = activeText.length();

        lastSpeechPosition = position;

        String remaining = activeText.substring(position);

        if (remaining.trim().isEmpty()) {
            String id = activeId;
            activeId = "";
            runJs("window.__voltageAndroidSpeechDone(" + id.replace("voltage:", "") + ")");
            return;
        }

        HashMap<String, String> params = new HashMap<>();
        params.put(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, activeId);

        tts.speak(
            remaining,
            TextToSpeech.QUEUE_FLUSH,
            params
        );
    }

    private class AndroidBridge {

        @JavascriptInterface
        public void speak(String text, int id) {
            handler.post(() -> {
                if (!ttsReady || tts == null) {
                    runJs("window.__voltageAndroidSpeechError(" + id + ")");
                    return;
                }

                activeText = text == null ? "" : text;
                activeId = "voltage:" + id;
                lastSpeechPosition = 0;
                speechPaused = false;

                speakFrom(0);
            });
        }

        @JavascriptInterface
        public void exportVoltageLog() {
            handler.post(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("text/plain");
                    intent.putExtra(Intent.EXTRA_TITLE, "voltage_edu_log.txt");
                    startActivityForResult(intent, EXPORT_LOG_REQUEST);
                } catch (Exception e) {
                    Toast.makeText(
                        MainActivity.this,
                        "تعذر فتح نافذة حفظ السجل: " + e.getMessage(),
                        Toast.LENGTH_LONG
                    ).show();
                    android.util.Log.e("VOLTAGE_EDU", "Log export request failed", e);
                }
            });
        }

        @JavascriptInterface
        public void stopSpeech() {
            handler.post(() -> {
                activeId = "";
                activeText = "";
                lastSpeechPosition = 0;
                speechPaused = false;

                if (tts != null) tts.stop();
            });
        }

        @JavascriptInterface
        public void pauseSpeech() {
            handler.post(() -> {
                if (tts != null && !activeId.isEmpty()) {
                    speechPaused = true;
                    tts.stop();
                }
            });
        }

        @JavascriptInterface
        public void resumeSpeech() {
            handler.post(() -> {
                if (speechPaused && ttsReady) {
                    speechPaused = false;
                    speakFrom(lastSpeechPosition);
                }
            });
        }

        @JavascriptInterface
        public void setLandscape() {
            handler.post(() -> {
                if (!orientationSaved) {
                    previousOrientation = getRequestedOrientation();
                    orientationSaved = true;
                }

                immersiveMode = true;
                setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);
            });
        }

        @JavascriptInterface
        public void restoreOrientation() {
            handler.post(() -> restorePreviousOrientation());
        }
    }

    private void restorePreviousOrientation() {
        immersiveMode = false;

        if (orientationSaved) {
            setRequestedOrientation(previousOrientation);
            orientationSaved = false;
        }
    }

    private void retryLoading() {
        if (webView == null || pageLoaded || attempts >= 30) return;

        attempts++;

        webView.postDelayed(() -> {
            if (pageLoaded) return;

            webView.loadUrl("http://127.0.0.1:5000");
            if (!pageLoaded) retryLoading();

        }, 1000);
    }

    @Override
    public void onBackPressed() {
        if (immersiveMode && webView != null) {
            webView.evaluateJavascript(
                "if(typeof exitImmersiveClass==='function')exitImmersiveClass();",
                null
            );
            return;
        }

        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);

        if (requestCode == EXPORT_LOG_REQUEST && resultCode == RESULT_OK
                && data != null && data.getData() != null) {
            try {
                Python py = Python.getInstance();
                PyObject module = py.getModule("app");
                String currentLog = module.callAttr("export_log_text").toString();

                try (OutputStream output = getContentResolver().openOutputStream(data.getData())) {
                    if (output == null) throw new Exception("تعذر فتح الملف");
                    output.write(currentLog.getBytes(StandardCharsets.UTF_8));
                    output.flush();
                }

                Toast.makeText(
                    this,
                    "تم تصدير أحدث سجل للبرنامج بنجاح",
                    Toast.LENGTH_LONG
                ).show();
            } catch (Exception e) {
                android.util.Log.e("VOLTAGE_EDU", "Log export failed", e);
                Toast.makeText(
                    this,
                    "فشل تصدير السجل: " + e.getMessage(),
                    Toast.LENGTH_LONG
                ).show();
            }
        }
    }

    @Override
    protected void onDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }

        super.onDestroy();
    }
}

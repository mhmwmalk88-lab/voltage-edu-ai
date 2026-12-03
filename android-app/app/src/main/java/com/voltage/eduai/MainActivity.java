package com.voltage.eduai;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.content.SharedPreferences;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Bundle;
import android.net.Uri;
import android.os.Environment;
import android.provider.Settings;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.Gravity;
import android.webkit.JavascriptInterface;
import android.webkit.JsPromptResult;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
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
import java.util.Set;
import java.util.Calendar;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import androidx.core.content.FileProvider;
import android.content.ContentValues;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.GeolocationPermissions;

public class MainActivity extends Activity {

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final ExecutorService updateExecutor = Executors.newSingleThreadExecutor();
    private String activeVoiceName = "صوت عربي افتراضي";
    private float activeSpeechPitch = 0.86f;
    private float activeSpeechRate = 0.94f;
    private final HashMap<String, android.speech.tts.Voice> availableArabicVoices = new HashMap<>();

    private static final int FILE_CHOOSER_REQUEST = 7314;
    private ValueCallback<Uri[]> pendingFileCallback;
    private Uri captureUri;
    private String pendingGeoOrigin;
    private GeolocationPermissions.Callback pendingGeoCallback;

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

    private int lastSpeechPosition = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        SharedPreferences prefs =
            getSharedPreferences("voltage_settings", MODE_PRIVATE);

        String savedKey = prefs.getString("gemini_key", "");
        String savedUpdateUrl = prefs.getString("update_manifest_url", "");
        startApplication(savedKey, savedUpdateUrl);
    }

    private void startApplication(String apiKey, String updateManifestUrl) {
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
            if (updateManifestUrl != null && !updateManifestUrl.isEmpty()) {
                environment.callAttr("__setitem__", "VOLTAGE_UPDATE_MANIFEST_URL", updateManifestUrl);
            }

            new Thread(() -> {
                try {
                    py.getModule("app").callAttr("start_server");
                } catch (Exception e) {
                    handler.post(() -> Toast.makeText(this,
                        "التطبيق واجه مشكلة في بدء التشغيل. اقفل التطبيق وافتحه مرة تانية.",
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
        layout.setBackgroundColor(Color.BLACK);

        android.widget.ImageView logo = new android.widget.ImageView(this);
        logo.setImageResource(R.drawable.voltage_logo);
        logo.setScaleType(android.widget.ImageView.ScaleType.FIT_CENTER);

        LinearLayout.LayoutParams logoParams =
            new LinearLayout.LayoutParams(240, 240);
        logoParams.bottomMargin = 18;

        layout.addView(logo, logoParams);

        TextView title = new TextView(this);
        title.setText("VOLTAGE EDU AI");
        title.setTextColor(Color.WHITE);
        title.setTextSize(27);
        title.setTypeface(Typeface.DEFAULT_BOLD);

        TextView subtitle = new TextView(this);
        subtitle.setText("LEARN WITHOUT LIMITS");
        subtitle.setTextColor(Color.GRAY);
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
        webView.getSettings().setMediaPlaybackRequiresUserGesture(false);
        webView.getSettings().setGeolocationEnabled(true);

        webView.addJavascriptInterface(new AndroidBridge(), "VoltageAndroid");

        // Android WebView needs WebChromeClient for HTML file inputs and JS prompt().
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                WebView view,
                ValueCallback<Uri[]> filePathCallback,
                FileChooserParams fileChooserParams
            ) {
                if (pendingFileCallback != null) {
                    pendingFileCallback.onReceiveValue(null);
                }
                pendingFileCallback = filePathCallback;

                String[] accept = fileChooserParams.getAcceptTypes();
                boolean wantsImage = false;
                if (accept != null) {
                    for (String a : accept) {
                        if (a != null && a.toLowerCase(Locale.ROOT).startsWith("image")) wantsImage = true;
                    }
                }
                try {
                    if (wantsImage && fileChooserParams.isCaptureEnabled()) {
                        File photo = new File(getCacheDir(), "capture_" + System.currentTimeMillis() + ".jpg");
                        captureUri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", photo);
                        Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        cam.putExtra(MediaStore.EXTRA_OUTPUT, captureUri);
                        cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivityForResult(cam, FILE_CHOOSER_REQUEST);
                    } else {
                        captureUri = null;
                        Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                        pick.addCategory(Intent.CATEGORY_OPENABLE);
                        pick.setType(wantsImage ? "image/*" : "application/pdf");
                        startActivityForResult(pick, FILE_CHOOSER_REQUEST);
                    }
                } catch (Exception e) {
                    pendingFileCallback = null;
                    filePathCallback.onReceiveValue(null);
                    Toast.makeText(MainActivity.this,
                        "تعذر فتح الملفات أو الكاميرا. جرّب مرة تانية.", Toast.LENGTH_LONG).show();
                }
                return true;
            }

            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                    callback.invoke(origin, true, false);
                    return;
                }
                pendingGeoOrigin = origin;
                pendingGeoCallback = callback;
                requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION}, 8301);
            }

            @Override
            public boolean onJsPrompt(
                WebView view, String url, String message,
                String defaultValue, JsPromptResult result
            ) {
                EditText input = new EditText(MainActivity.this);
                input.setSingleLine(true);
                input.setText(defaultValue == null ? "" : defaultValue);
                input.setHint("اكتب اسم الدرس هنا");
                new AlertDialog.Builder(MainActivity.this)
                    .setTitle(message == null ? "إدخال" : message)
                    .setView(input)
                    .setPositiveButton("متابعة", (dialog, which) ->
                        result.confirm(input.getText().toString().trim()))
                    .setNegativeButton("إلغاء", (dialog, which) -> result.cancel())
                    .setOnCancelListener(dialog -> result.cancel())
                    .show();
                return true;
            }
        });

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

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST) {
            if (pendingFileCallback == null) return;
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                results = new Uri[]{data.getData()};
            } else if (resultCode == RESULT_OK && captureUri != null) {
                results = new Uri[]{captureUri};
            }
            captureUri = null;
            pendingFileCallback.onReceiveValue(results);
            pendingFileCallback = null;
        }
    }

    private void initializeTTS() {
        tts = new TextToSpeech(this, status -> {
            if (status != TextToSpeech.SUCCESS) {
                showTTSMessage("تعذر تشغيل محرك الصوت في الجهاز");
                return;
            }

            int result = tts.setLanguage(new Locale("ar", "EG"));
            if (result == TextToSpeech.LANG_MISSING_DATA || result == TextToSpeech.LANG_NOT_SUPPORTED) {
                result = tts.setLanguage(new Locale("ar"));
            }
            if (result == TextToSpeech.LANG_MISSING_DATA || result == TextToSpeech.LANG_NOT_SUPPORTED) {
                showTTSMessage("الصوت العربي غير متوفر. حمّل بيانات العربية من إعدادات تحويل النص إلى كلام.");
                return;
            }

            // Prefer an installed Egyptian Arabic voice. Android does not expose
            // a reliable gender field, so never claim that a voice is male unless
            // its engine name explicitly indicates it.
            try {
                Set<android.speech.tts.Voice> voices = tts.getVoices();
                android.speech.tts.Voice selected = null;
                if (voices != null) {
                    for (android.speech.tts.Voice voice : voices) {
                        if (voice == null || voice.getLocale() == null || !"ar".equalsIgnoreCase(voice.getLocale().getLanguage())) continue;
                        String tag = voice.getLocale().toLanguageTag().toLowerCase(Locale.ROOT);
                        availableArabicVoices.put(voice.getName(), voice);
                        String name = voice.getName() == null ? "" : voice.getName().toLowerCase(Locale.ROOT);
                        if (tag.equals("ar-eg") || tag.startsWith("ar-eg-")) {
                            if (selected == null) selected = voice;
                            if ((name.contains("male") || name.contains("man")) && !name.contains("female")) {
                                selected = voice;
                            }
                        }
                    }
                }
                if (selected != null) {
                    tts.setVoice(selected);
                    activeVoiceName = selected.getName() + " (" + selected.getLocale().toLanguageTag() + ")";
                } else {
                    activeVoiceName = "محرك الجهاز — العربية المصرية غير متاحة كصوت مستقل";
                }
            } catch (Exception ignored) {
                activeVoiceName = "محرك الجهاز — العربية المصرية";
            }
            tts.setSpeechRate(activeSpeechRate);
            tts.setPitch(activeSpeechPitch);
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
        public void saveGeminiApiKey(String key) {
            handler.post(() -> {
                String clean = key == null ? "" : key.trim();
                getSharedPreferences("voltage_settings", MODE_PRIVATE)
                    .edit().putString("gemini_key", clean).apply();
                try {
                    Python.getInstance().getModule("app").callAttr("set_api_key", clean);
                    Toast.makeText(MainActivity.this,
                        clean.isEmpty() ? "تم مسح مفتاح Gemini" : "تم حفظ مفتاح Gemini بأمان",
                        Toast.LENGTH_LONG).show();
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this,
                        "تعذر تحديث إعداد الذكاء الاصطناعي. أعد فتح التطبيق.",
                        Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface
        public String getUpdateManifestUrl() {
            return getSharedPreferences("voltage_settings", MODE_PRIVATE).getString("update_manifest_url", "");
        }

        @JavascriptInterface
        public void saveUpdateManifestUrl(String url) {
            String clean = url == null ? "" : url.trim();
            if (!clean.isEmpty() && !clean.startsWith("https://")) {
                Toast.makeText(MainActivity.this, "رابط التحديث لازم يبدأ بـ HTTPS.", Toast.LENGTH_LONG).show();
                return;
            }
            getSharedPreferences("voltage_settings", MODE_PRIVATE).edit().putString("update_manifest_url", clean).apply();
            try {
                Python.getInstance().getModule("app").callAttr("set_update_manifest_url", clean);
                Toast.makeText(MainActivity.this, clean.isEmpty() ? "تم مسح رابط التحديثات" : "تم حفظ رابط التحديثات", Toast.LENGTH_SHORT).show();
            } catch (Exception e) {
                Toast.makeText(MainActivity.this, "تم حفظ الرابط. هيتم استخدامه عند فتح التطبيق مرة تانية.", Toast.LENGTH_LONG).show();
            }
        }

        @JavascriptInterface
        public void requestNotifications() {
            handler.post(() -> {
                createNotificationChannel();
                if (Build.VERSION.SDK_INT >= 33 &&
                    checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                        != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 8201);
                } else {
                    Toast.makeText(MainActivity.this, "الإشعارات مفعلة", Toast.LENGTH_SHORT).show();
                    enableDefaultReminders();
                }
            });
        }

        @JavascriptInterface
        public void requestNotificationsOnce() {
            handler.post(() -> {
                SharedPreferences prefs = getSharedPreferences("voltage_settings", MODE_PRIVATE);
                if (prefs.getBoolean("notification_permission_prompted", false)) return;
                prefs.edit().putBoolean("notification_permission_prompted", true).apply();
                createNotificationChannel();
                if (Build.VERSION.SDK_INT >= 33 &&
                    checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                        != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 8201);
                }
            });
        }

        @JavascriptInterface
        public void showNotification(String title, String message) {
            handler.post(() -> postNotification(title, message));
        }

        @JavascriptInterface
        public void scheduleReminder(long whenMillis, String title, String message) {
            handler.post(() -> {
                if (whenMillis <= System.currentTimeMillis()) return;
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    Toast.makeText(MainActivity.this, "اسمح بالإشعارات أولاً من الإعدادات.", Toast.LENGTH_LONG).show();
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 8201);
                    return;
                }
                createNotificationChannel();
                Intent intent = new Intent(MainActivity.this, ReminderReceiver.class);
                intent.putExtra("title", title);
                intent.putExtra("message", message);
                int requestCode = (int)(whenMillis & 0x7fffffff);
                PendingIntent pending = PendingIntent.getBroadcast(
                    MainActivity.this, requestCode, intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                AlarmManager alarms = (AlarmManager)getSystemService(ALARM_SERVICE);
                if (alarms != null) {
                    alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, whenMillis, pending);
                    Toast.makeText(MainActivity.this, "تم حفظ التذكير", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public String getSpeechStatus() {
            return ttsReady ? "الصوت الحالي: " + activeVoiceName + " — جودة الصوت ونوعه يعتمدان على محرك النطق المثبت على جهازك." : "محرك الصوت لسه بيجهّز أو بيانات العربية غير متاحة.";
        }

        @JavascriptInterface
        public String getArabicVoicesJson() {
            StringBuilder result = new StringBuilder("[");
            boolean first = true;
            for (android.speech.tts.Voice voice : availableArabicVoices.values()) {
                if (!first) result.append(",");
                first = false;
                result.append("{\"name\":").append(JSONObjectQuote(voice.getName()))
                    .append(",\"locale\":").append(JSONObjectQuote(voice.getLocale().toLanguageTag())).append("}");
            }
            return result.append("]").toString();
        }

        @JavascriptInterface
        public void selectSpeechVoice(String name) {
            handler.post(() -> {
                android.speech.tts.Voice voice = availableArabicVoices.get(name);
                if (tts != null && voice != null) {
                    int result = tts.setVoice(voice);
                    if (result == TextToSpeech.SUCCESS) activeVoiceName = voice.getName() + " (" + voice.getLocale().toLanguageTag() + ")";
                }
            });
        }

        @JavascriptInterface
        public void setSpeechStyle(float pitch, float rate) {
            handler.post(() -> {
                activeSpeechPitch = Math.max(0.65f, Math.min(1.35f, pitch));
                activeSpeechRate = Math.max(0.78f, Math.min(1.12f, rate));
                if (tts != null && ttsReady) {
                    tts.setPitch(activeSpeechPitch);
                    tts.setSpeechRate(activeSpeechRate);
                }
            });
        }

        @JavascriptInterface
        public void markLessonAttended() {
            getSharedPreferences("voltage_settings", MODE_PRIVATE).edit()
                .putString("last_lesson_day", new java.text.SimpleDateFormat("yyyyMMdd", Locale.US).format(new java.util.Date()))
                .apply();
        }

        @JavascriptInterface
        public void scheduleDailyReminder(int hour, int minute) {
            handler.post(() -> {
                if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return;
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    Toast.makeText(MainActivity.this, "اسمح بالإشعارات أولاً من الإعدادات.", Toast.LENGTH_LONG).show();
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 8201);
                    return;
                }
                getSharedPreferences("voltage_settings", MODE_PRIVATE).edit()
                    .putBoolean("daily_reminder_enabled", true).putInt("daily_reminder_hour", hour)
                    .putInt("daily_reminder_minute", minute).apply();
                ReminderScheduler.schedule(MainActivity.this, hour, minute);
                Toast.makeText(MainActivity.this, "تم تفعيل تذكير يومي اختياري.", Toast.LENGTH_SHORT).show();
            });
        }

        @JavascriptInterface
        public void cancelDailyReminder() {
            getSharedPreferences("voltage_settings", MODE_PRIVATE).edit().putBoolean("daily_reminder_enabled", false).apply();
            ReminderScheduler.cancel(MainActivity.this);
        }

        @JavascriptInterface
        public void downloadAndInstall(String url, String sha256, long expectedBytes) {
            handler.post(() -> {
                if (url == null || !url.startsWith("https://") || sha256 == null || !sha256.matches("(?i)[a-f0-9]{64}") || expectedBytes < 1 || expectedBytes > 120L * 1024L * 1024L) {
                    runJs("window.onVoltageUpdateFinished(false,'بيانات التحديث غير آمنة أو غير مكتملة.')");
                    return;
                }
                updateExecutor.execute(() -> downloadUpdateApk(url, sha256.toLowerCase(Locale.ROOT), expectedBytes));
            });
        }

        @JavascriptInterface
        public void scheduleAdhan(String json) {
            AdhanScheduler.schedule(MainActivity.this, json == null ? "" : json);
        }

        @JavascriptInterface
        public void cancelAdhan() {
            AdhanScheduler.cancelAll(MainActivity.this);
            getSharedPreferences("voltage_settings", MODE_PRIVATE).edit().remove("adhan_json").apply();
        }

        @JavascriptInterface
        public boolean canScheduleExact() {
            if (Build.VERSION.SDK_INT < 31) return true;
            AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE);
            return am != null && am.canScheduleExactAlarms();
        }

        @JavascriptInterface
        public void requestExactAlarm() {
            handler.post(() -> {
                try {
                    if (Build.VERSION.SDK_INT >= 31) {
                        AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE);
                        if (am != null && !am.canScheduleExactAlarms()) {
                            startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName())));
                            return;
                        }
                    }
                    Toast.makeText(MainActivity.this, "المنبهات الدقيقة مفعّلة", Toast.LENGTH_SHORT).show();
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "تعذر فتح الإعداد", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void openBatterySettings() {
            handler.post(() -> {
                try {
                    startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "تعذر فتح إعداد البطارية", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void saveImageBase64(String b64, String name) {
            try {
                byte[] data = Base64.decode(b64, Base64.DEFAULT);
                String fn = (name == null || name.isEmpty()) ? "voltage.png" : name.replaceAll("[^A-Za-z0-9._-]", "_");
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Images.Media.DISPLAY_NAME, fn);
                    v.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                    v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/VOLTAGE");
                    Uri u = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                    if (u == null) throw new Exception("insert failed");
                    java.io.OutputStream os = getContentResolver().openOutputStream(u);
                    try { os.write(data); } finally { os.close(); }
                } else {
                    File dir = getExternalFilesDir(Environment.DIRECTORY_PICTURES);
                    FileOutputStream fo = new FileOutputStream(new File(dir, fn));
                    try { fo.write(data); } finally { fo.close(); }
                }
            } catch (Exception e) {
                handler.post(() -> Toast.makeText(MainActivity.this, "تعذر حفظ الصورة", Toast.LENGTH_SHORT).show());
            }
        }

        @JavascriptInterface
        public void openExternal(String url) {
            handler.post(() -> {
                try {
                    Uri u = Uri.parse(url == null ? "" : url.trim());
                    String host = u.getHost() == null ? "" : u.getHost().toLowerCase(Locale.ROOT);
                    boolean ok = "https".equals(u.getScheme()) && (host.equals("aistudio.google.com") || host.equals("github.com"));
                    if (!ok) { Toast.makeText(MainActivity.this, "الرابط ده مش مسموح يتفتح من هنا.", Toast.LENGTH_SHORT).show(); return; }
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "تعذر فتح المتصفح. انسخ الرابط وافتحه بنفسك.", Toast.LENGTH_LONG).show();
                }
            });
        }

        /** Remembers the app version in which a code error happened (0 = none) so the background check can say "المستر خف". */
        @JavascriptInterface
        public void setIncidentPending(int versionCode) {
            getSharedPreferences("voltage_settings", MODE_PRIVATE).edit()
                .putInt("incident_vc", Math.max(0, versionCode))
                .putInt("incident_notified_vc", 0).apply();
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

    private void downloadUpdateApk(String url, String expectedSha256, long expectedBytes) {
        File target = null;
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) new URL(url).openConnection();
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(30000);
            connection.setInstanceFollowRedirects(true);
            connection.setRequestProperty("User-Agent", "VOLTAGE-EDU-AI-Updater");
            connection.connect();
            if (connection.getURL() == null || !"https".equalsIgnoreCase(connection.getURL().getProtocol())) throw new Exception("رابط التنزيل النهائي لازم يظل HTTPS.");
            if (connection.getResponseCode() != HttpURLConnection.HTTP_OK) throw new Exception("خادم التحديث لم يرجع ملف APK صالحًا.");
            long announced = connection.getContentLengthLong();
            if (announced > 0 && announced != expectedBytes) throw new Exception("حجم الملف لا يطابق بيانات التحديث.");
            File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (dir == null) dir = getCacheDir();
            if (!dir.exists() && !dir.mkdirs()) throw new Exception("تعذر تجهيز مساحة التنزيل.");
            target = new File(dir, "voltage-edu-update.apk");
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            long total = 0;
            byte[] buffer = new byte[32768];
            try (InputStream in = connection.getInputStream(); FileOutputStream out = new FileOutputStream(target)) {
                int read;
                while ((read = in.read(buffer)) != -1) {
                    total += read;
                    if (total > 120L * 1024L * 1024L || total > expectedBytes) throw new Exception("حجم التنزيل تجاوز الحجم المعلن.");
                    out.write(buffer, 0, read);
                    digest.update(buffer, 0, read);
                    final int percent = (int)Math.min(99, total * 100L / expectedBytes);
                    runJs("window.onVoltageUpdateProgress(" + percent + "," + JSONObjectQuote("جاري تنزيل التحديث " + percent + "%") + ")");
                }
                out.getFD().sync();
            }
            StringBuilder actual = new StringBuilder();
            for (byte b : digest.digest()) actual.append(String.format(Locale.US, "%02x", b));
            if (total != expectedBytes || !actual.toString().equals(expectedSha256)) throw new Exception("فشل التحقق من سلامة التحديث. الملف لم يتم فتحه للتثبيت.");
            File completedApk = target;
            handler.post(() -> openApkInstaller(completedApk));
        } catch (Exception e) {
            if (target != null && target.exists()) target.delete();
            String message = e.getMessage() == null ? "تعذر تنزيل التحديث." : e.getMessage();
            runJs("window.onVoltageUpdateFinished(false," + JSONObjectQuote(message) + ")");
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private String JSONObjectQuote(String value) {
        return "\"" + String.valueOf(value).replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ") + "\"";
    }

    private void openApkInstaller(File apk) {
        try {
            if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getPackageName()));
                settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(settings);
                runJs("window.onVoltageUpdateFinished(true,'تم تنزيل التحديث والتحقق منه. اسمح بالتثبيت من هذا المصدر ثم اضغط تنزيل وتثبيت مرة أخرى.')");
                return;
            }
            Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", apk);
            Intent install = new Intent(Intent.ACTION_VIEW);
            install.setDataAndType(uri, "application/vnd.android.package-archive");
            install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(install);
            runJs("window.onVoltageUpdateFinished(true,'تم فتح شاشة تثبيت Android. راجع الإصدار ووافق لو حابب تثبته.')");
        } catch (Exception e) {
            runJs("window.onVoltageUpdateFinished(false,'تعذر فتح مثبت Android. جرّب تنزيل التحديث مرة أخرى.')");
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                "voltage_updates", "VOLTAGE EDU AI",
                NotificationManager.IMPORTANCE_DEFAULT
            );
            channel.setDescription("تنبيهات جاهزية الحصص والتحديثات");
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) manager.createNotificationChannel(channel);
        }
    }

    private void postNotification(String title, String message) {
        createNotificationChannel();
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) return;
        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(this, "voltage_updates")
            : new Notification.Builder(this);
        builder.setSmallIcon(R.drawable.ic_launcher_foreground)
            .setContentTitle(title == null ? "VOLTAGE EDU AI" : title)
            .setContentText(message == null ? "" : message)
            .setAutoCancel(true);
        NotificationManager manager =
            (NotificationManager)getSystemService(NOTIFICATION_SERVICE);
        if (manager != null) manager.notify((int)(System.currentTimeMillis() & 0x7fffffff), builder.build());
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

    /** First time notifications are allowed: turn on the motivational reminders (the student can switch them off in settings). */
    private void enableDefaultReminders() {
        SharedPreferences sp = getSharedPreferences("voltage_settings", MODE_PRIVATE);
        if (sp.contains("daily_reminder_enabled")) return;
        sp.edit().putBoolean("daily_reminder_enabled", true).putInt("daily_reminder_hour", 10).putInt("daily_reminder_minute", 0).apply();
        ReminderScheduler.schedule(this, 10, 0);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == 8301) {
            boolean ok = false;
            for (int r : grantResults) if (r == PackageManager.PERMISSION_GRANTED) ok = true;
            if (pendingGeoCallback != null) { pendingGeoCallback.invoke(pendingGeoOrigin, ok, false); }
            pendingGeoCallback = null; pendingGeoOrigin = null;
        }
        if (requestCode == 8201) {
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            Toast.makeText(this, granted ? "تم السماح بالإشعارات." : "الإشعارات متوقفة؛ تقدر تفعّلها لاحقًا من إعدادات الجهاز.", Toast.LENGTH_LONG).show();
            if (granted) enableDefaultReminders();
        }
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

        if (webView != null) {
            webView.evaluateJavascript("(window.voltageHardwareBack?window.voltageHardwareBack():'exit')", value -> {
                if (value != null && value.contains("exit")) {
                    MainActivity.super.onBackPressed();
                }
            });
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (pendingFileCallback != null) {
            pendingFileCallback.onReceiveValue(null);
            pendingFileCallback = null;
        }
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        updateExecutor.shutdownNow();
        super.onDestroy();
    }
}
